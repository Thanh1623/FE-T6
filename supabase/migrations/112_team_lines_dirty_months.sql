-- 112: Bảng đơn QLHH (sales.team_lines) chỉ tính lại THÁNG CÓ DỮ LIỆU THẬT SỰ ĐỔI; tháng cũ đã xong không bị đụng tới. CHẠY TAY trong Supabase SQL Editor, SAU 111. Chạy lại vẫn an toàn.
-- Vì sao (2/12/2026): chỉ đổi team của MỘT Page Ads là cả bảng bị đánh dấu "cũ" → tr_lines tính trực tiếp từ 106.000 dòng đơn cho cả 9 team → database nghẽn,
-- mọi hàm QLHH quá 8 giây, cả web chậm. Bản 093 chỉ có một cờ "cũ" cho toàn bảng nên đơn nhập hôm nay cũng buộc tính lại tháng 12/2025.
-- Cách mới:
--   • sales.team_lines_dirty: danh sách THÁNG (giờ VN) cần tính lại. Các trigger ghi vào đây đúng các tháng của dòng đơn bị đổi (đơn, tồn SKU/giá vốn, nhân viên, đơn chế tác, điều chỉnh,
--     Page đổi sang / khỏi team ADS). Nhập lại file không đổi gì thì không đánh dấu gì (khớp với bỏ qua đơn không đổi ở lúc nhập).
--   • tr_lines: tháng không bị đánh dấu → đọc bảng (nhanh); tháng bị đánh dấu → tính trực tiếp CHỈ tháng đó. Chỉ khi cờ "cũ toàn bảng" (TRUNCATE, chưa dựng lần đầu) mới tính trực tiếp tất cả.
--   • Dựng lại: chỉ các tháng bị đánh dấu (team_lines_part_range đã có từ 108); thêm tham số p_full cho team_lines_finish.
-- Chạy xong PHẢI chạy một lần:   select sales.refresh_team_lines(true);   (dựng lại toàn bộ, SQL Editor không bị giới hạn 8 giây; sau đó bảng "sạch").

create table if not exists sales.team_lines_dirty (
  month date primary key,                                   -- ngày đầu tháng (giờ VN)
  marked_at timestamptz not null default clock_timestamp()
);
alter table sales.team_lines_dirty enable row level security;
grant all on sales.team_lines_dirty to service_role;
revoke all on sales.team_lines_dirty from anon, authenticated;

-- Tháng (giờ VN) của một thời điểm, trả ngày đầu tháng
create or replace function sales.tl_month(p_at timestamptz)
returns date
language sql stable
as $$ select date_trunc('month', p_at at time zone 'Asia/Ho_Chi_Minh')::date $$;

create or replace function sales.tl_mark_months(p_months date[])
returns void
language sql volatile
as $$
  insert into sales.team_lines_dirty (month) select distinct m from unnest(p_months) m where m is not null
  on conflict (month) do update set marked_at = clock_timestamp()
$$;

-- ===== Trigger: ghi tháng bị đổi =====
-- dòng đơn
create or replace function sales.tl_lines_changed()
returns trigger
language plpgsql
as $$
begin
  if TG_OP <> 'DELETE' then perform sales.tl_mark_months(array(select distinct sales.tl_month(ordered_at) from new_rows)); end if;
  if TG_OP <> 'INSERT' then perform sales.tl_mark_months(array(select distinct sales.tl_month(ordered_at) from old_rows)); end if;
  return null;
end
$$;
-- đơn chế tác / điều chỉnh đơn (khoá order_id)
create or replace function sales.tl_orders_changed()
returns trigger
language plpgsql
as $$
begin
  if TG_OP <> 'DELETE' then
    perform sales.tl_mark_months(array(select distinct sales.tl_month(l.ordered_at) from sales.imported_order_lines l where l.order_id in (select order_id from new_rows)));
  end if;
  if TG_OP <> 'INSERT' then
    perform sales.tl_mark_months(array(select distinct sales.tl_month(l.ordered_at) from sales.imported_order_lines l where l.order_id in (select order_id from old_rows)));
  end if;
  return null;
end
$$;
-- tồn SKU: chỉ khi tên / mã SPU / giá vốn của SKU đổi (nhập tồn hàng ngày ghi lại cả bảng nhưng thường không đổi gì)
create or replace function sales.tl_skus_changed()
returns trigger
language plpgsql
as $$
declare v_skus text[];
begin
  if TG_OP = 'INSERT' then v_skus := array(select sku from new_rows);
  elsif TG_OP = 'DELETE' then v_skus := array(select sku from old_rows);
  else
    v_skus := array(select sku from (select sku, name, code, cost_price from new_rows except select sku, name, code, cost_price from old_rows) a
                    union select sku from (select sku, name, code, cost_price from old_rows except select sku, name, code, cost_price from new_rows) b);
  end if;
  if coalesce(array_length(v_skus, 1), 0) > 0 then
    perform sales.tl_mark_months(array(select distinct sales.tl_month(l.ordered_at) from sales.imported_order_lines l where l.sku = any(v_skus)));
  end if;
  return null;
end
$$;
-- nhân viên → team: chỉ khi nhân viên mới / đổi team / bị xoá
create or replace function sales.tl_staff_changed()
returns trigger
language plpgsql
as $$
declare v_names text[];
begin
  if TG_OP = 'INSERT' then v_names := array(select sapo_name from new_rows);
  elsif TG_OP = 'DELETE' then v_names := array(select sapo_name from old_rows);
  else
    v_names := array(select sapo_name from (select sapo_name, team from new_rows except select sapo_name, team from old_rows) a
                     union select sapo_name from (select sapo_name, team from old_rows except select sapo_name, team from new_rows) b);
  end if;
  if coalesce(array_length(v_names, 1), 0) > 0 then
    perform sales.tl_mark_months(array(select distinct sales.tl_month(l.ordered_at) from sales.imported_order_lines l where l.staff = any(v_names)));
  end if;
  return null;
end
$$;
-- Page đổi sang / khỏi team ADS → các tháng có đơn mang tag của Page đó (đổi team khác không ảnh hưởng bảng đơn)
create or replace function sales.tl_channels_changed()
returns trigger
language plpgsql
as $$
declare v_ads uuid; v_months date[];
begin
  select id into v_ads from core.teams where upper(name) = 'ADS' limit 1;
  if v_ads is null then return null; end if;
  v_months := array(
    select distinct sales.tl_month(l.ordered_at)
    from (select n.id, n.name from new_rows n join old_rows o on o.id = n.id
          where n.team_id is distinct from o.team_id and (n.team_id = v_ads or o.team_id = v_ads)) c
    join sales.imported_order_lines l on l.tags ilike '%' || c.id || '%' or l.tags ilike '%page_' || c.name || '%');
  perform sales.tl_mark_months(v_months);
  return null;
end
$$;

-- thay các trigger "đánh dấu cũ toàn bảng" (093) bằng trigger theo tháng; TRUNCATE vẫn đánh dấu cũ toàn bảng
do $$
declare t text;
begin
  foreach t in array array['imported_order_lines', 'inventory_skus', 'staff_teams', 'craft_orders', 'order_adjust'] loop
    execute format('drop trigger if exists team_lines_dirty_ins on sales.%I', t);
    execute format('drop trigger if exists team_lines_dirty_upd on sales.%I', t);
    execute format('drop trigger if exists team_lines_dirty_del on sales.%I', t);
    execute format('drop trigger if exists team_lines_months_ins on sales.%I', t);
    execute format('drop trigger if exists team_lines_months_upd on sales.%I', t);
    execute format('drop trigger if exists team_lines_months_del on sales.%I', t);
  end loop;
  execute 'create trigger team_lines_months_ins after insert on sales.imported_order_lines referencing new table as new_rows for each statement execute function sales.tl_lines_changed()';
  execute 'create trigger team_lines_months_upd after update on sales.imported_order_lines referencing old table as old_rows new table as new_rows for each statement execute function sales.tl_lines_changed()';
  execute 'create trigger team_lines_months_del after delete on sales.imported_order_lines referencing old table as old_rows for each statement execute function sales.tl_lines_changed()';
  foreach t in array array['craft_orders', 'order_adjust'] loop
    execute format('create trigger team_lines_months_ins after insert on sales.%I referencing new table as new_rows for each statement execute function sales.tl_orders_changed()', t);
    execute format('create trigger team_lines_months_upd after update on sales.%I referencing old table as old_rows new table as new_rows for each statement execute function sales.tl_orders_changed()', t);
    execute format('create trigger team_lines_months_del after delete on sales.%I referencing old table as old_rows for each statement execute function sales.tl_orders_changed()', t);
  end loop;
  execute 'create trigger team_lines_months_ins after insert on sales.inventory_skus referencing new table as new_rows for each statement execute function sales.tl_skus_changed()';
  execute 'create trigger team_lines_months_upd after update on sales.inventory_skus referencing old table as old_rows new table as new_rows for each statement execute function sales.tl_skus_changed()';
  execute 'create trigger team_lines_months_del after delete on sales.inventory_skus referencing old table as old_rows for each statement execute function sales.tl_skus_changed()';
  execute 'create trigger team_lines_months_ins after insert on sales.staff_teams referencing new table as new_rows for each statement execute function sales.tl_staff_changed()';
  execute 'create trigger team_lines_months_upd after update on sales.staff_teams referencing old table as old_rows new table as new_rows for each statement execute function sales.tl_staff_changed()';
  execute 'create trigger team_lines_months_del after delete on sales.staff_teams referencing old table as old_rows for each statement execute function sales.tl_staff_changed()';
end $$;
drop trigger if exists team_lines_dirty_channel_team on social.channels;
drop trigger if exists team_lines_months_upd on social.channels;
create trigger team_lines_months_upd after update on social.channels referencing old table as old_rows new table as new_rows for each statement execute function sales.tl_channels_changed();

-- ===== tr_lines: tháng sạch đọc bảng; tháng bị đánh dấu tính trực tiếp CHỈ tháng đó =====
create or replace function sales.tr_lines(p_team text)
returns table (order_id text, sku text, code text, qty numeric, price numeric, status text, ordered_at timestamptz, delivered_at timestamptz,
               staff text, od date, dd date, canc boolean, mat int, cost_price numeric, craft boolean, craft_kind text)
language plpgsql stable
rows 15000
as $$
declare v_ads text[]; v_full boolean; v_months date[]; v_lo timestamptz;
begin
  v_full := coalesce((select m.dirty from sales.team_lines_meta m where m.id = 1), true);
  if not v_full then v_months := array(select d.month from sales.team_lines_dirty d); end if;
  if v_full or coalesce(array_length(v_months, 1), 0) > 0 then
    v_ads := sales.ads_order_tags();
    v_lo := case when v_full then '-infinity'::timestamptz else (select (min(x)::timestamp at time zone 'Asia/Ho_Chi_Minh') from unnest(v_months) x) end;
    return query
    with s as materialized (
      select l.* from sales.imported_order_lines l
      join sales.staff_teams t on t.sapo_name = l.staff
      where t.team = p_team and l.order_id not like 'RD%' and l.ordered_at >= v_lo
        and (v_full or sales.tl_month(l.ordered_at) = any(v_months))
    )
    select l.order_id::text, l.sku::text, l.code::text, l.qty::numeric, l.price::numeric, l.status::text, l.ordered_at, l.delivered_at, l.staff::text,
           (l.ordered_at at time zone 'Asia/Ho_Chi_Minh')::date, (l.delivered_at at time zone 'Asia/Ho_Chi_Minh')::date,
           coalesce(l.status ~* 'hủy|huỷ', false),
           case when l.sku ~* '-g(10|14|18|24)-' or k.name ~* 'v(10|14|18|24)k|vàng|gold' then 1
                when l.sku ~* '-s-' or k.name ~* 's925|s990|s999|bạc|silver' then 0 else 2 end,
           k.cost_price::numeric,
           (co.order_id is not null or l.code ilike 'MATRUNG%'),
           coalesce(co.kind, case when l.code ilike '%VANG' then 'vang' when l.code ilike 'MATRUNG%' then 'bac' end)
    from s l
    left join sales.inventory_skus k on k.sku = l.sku
    left join sales.craft_orders co on co.order_id = l.order_id
    where not exists (select 1 from unnest(string_to_array(coalesce(l.tags, ''), ',')) x where lower(trim(x)) = any(v_ads))
      and not exists (select 1 from sales.imported_order_lines n where n.order_id = l.order_id and n.updated_at > l.updated_at)
      and not exists (select 1 from sales.order_adjust a where a.order_id = l.order_id and a.kind = 'exclude');
  end if;
  if not v_full then
    return query
    select tl.order_id, tl.sku, tl.code, tl.qty, tl.price, tl.status, tl.ordered_at, tl.delivered_at, tl.staff, tl.od, tl.dd, tl.canc, tl.mat, tl.cost_price, tl.craft, tl.craft_kind
    from sales.team_lines tl
    where tl.team = p_team and (v_months is null or not (date_trunc('month', tl.od)::date = any(v_months)));
  end if;
end
$$;

-- ===== Dựng lại =====
-- p_full = true (mặc định): vừa dựng cả bảng → xoá cờ "cũ toàn bảng" nếu không có thay đổi nào kể từ p_started; p_full = false: chỉ vừa dựng các tháng bị đánh dấu
drop function if exists sales.team_lines_finish(timestamptz);
create or replace function sales.team_lines_finish(p_started timestamptz, p_full boolean default true)
returns jsonb
language plpgsql
as $$
declare v_clean int := 0; v_rows int;
begin
  delete from sales.team_lines where team not in (select team from sales.staff_teams where team is not null);
  select count(*) into v_rows from sales.team_lines;
  delete from sales.team_lines_dirty where marked_at < p_started;   -- tháng đánh dấu lại SAU p_started giữ nguyên
  if p_full then
    update sales.team_lines_meta set dirty = false, built_at = now(), rows = v_rows where id = 1 and changed_at < p_started;
    get diagnostics v_clean = row_count;
  else
    update sales.team_lines_meta set built_at = now(), rows = v_rows where id = 1;
  end if;
  return jsonb_build_object('clean', coalesce((select not m.dirty from sales.team_lines_meta m where m.id = 1), false) and not exists (select 1 from sales.team_lines_dirty),
                            'rows', v_rows, 'full', p_full);
end
$$;

-- Bản một lần cho SQL Editor (không giới hạn 8 giây). p_force hoặc cờ "cũ toàn bảng" → dựng cả bảng; không thì chỉ các tháng bị đánh dấu
create or replace function sales.refresh_team_lines(p_force boolean default false)
returns jsonb
language plpgsql
as $$
declare v_started timestamptz := clock_timestamp(); tm text; mo date; v_full boolean; v_months date[];
begin
  v_full := p_force or coalesce((select dirty from sales.team_lines_meta where id = 1), true);
  v_months := array(select month from sales.team_lines_dirty order by month);
  if not v_full and coalesce(array_length(v_months, 1), 0) = 0 then return jsonb_build_object('skipped', true); end if;
  foreach tm in array sales.team_lines_teams() loop
    if v_full then perform sales.team_lines_part(tm);
    else foreach mo in array v_months loop perform sales.team_lines_part_range(tm, mo, (mo + interval '1 month')::date); end loop;
    end if;
  end loop;
  return sales.team_lines_finish(v_started, v_full);
end
$$;

do $$
declare f text;
begin
  foreach f in array array['sales.tl_month(timestamptz)', 'sales.tl_mark_months(date[])', 'sales.tr_lines(text)', 'sales.team_lines_finish(timestamptz, boolean)', 'sales.refresh_team_lines(boolean)'] loop
    execute format('grant execute on function %s to service_role', f);
    execute format('revoke all on function %s from anon, authenticated, public', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
-- BƯỚC SAU CÙNG (chạy riêng, 1 lệnh):   select sales.refresh_team_lines(true);
