-- 111: QLHH loại đơn của MỌI kênh (Page) đang gán team "ADS" — không còn danh sách tag gõ cứng. CHẠY TAY trong Supabase SQL Editor, SAU 110. Chạy lại vẫn an toàn.
-- Vì sao (28/11/2026): đơn kênh Ads không được tính cho team bán hàng. Trang SPU đã loại theo kênh gán team ADS, còn QLHH chỉ loại đúng 2 tag gõ cứng trong SQL
-- ('page_id_1659994180936411', 'page_huyk - trang sức thiết kế') → hai trang lệch nhau: 90 đơn Page "HuyK - Trang Sức Đính Đá" và "HuyK Trang Sức Moissanite"
-- vẫn nằm trong team Hồng Ngọc (và 57 đơn trong Ngọc Lục Bảo). Nay danh sách Page Ads lấy từ bảng kênh: gán Page vào team ADS (Quản lý → Team) là xong, cả hai trang cùng theo.
-- Quy tắc nhận diện giống lib/spu-data (isAdsTags + teamOfTags): tag "page_id_<id>" hoặc "<id>" của Page, "page_<tên Page>", "tiktok_business_<tên>" của kênh ADS; thêm 2 tag cũ cho chắc.
-- Gán / đổi team của Page → bảng đệm sales.team_lines được đánh dấu "cũ" (trigger bên dưới); ứng dụng tự dựng lại.
-- Chạy xong: nhắn tôi để dựng lại bảng (hoặc  select sales.refresh_team_lines(true);  nếu không bị quá 8 giây thì ứng dụng tự lo).

create or replace function sales.ads_order_tags()
returns text[]
language sql stable
as $$
  select coalesce(array_agg(distinct t), '{}') from (
    select 'page_id_1659994180936411' t
    union all select 'page_huyk - trang sức thiết kế'
    union all select lower('page_id_' || c.id) from social.channels c join core.teams tm on tm.id = c.team_id where upper(tm.name) = 'ADS' and c.id ~ '^[0-9]+$'
    union all select lower(c.id)               from social.channels c join core.teams tm on tm.id = c.team_id where upper(tm.name) = 'ADS' and c.id ~ '^[0-9]{6,}$'
    union all select lower('page_' || trim(c.name)) from social.channels c join core.teams tm on tm.id = c.team_id where upper(tm.name) = 'ADS'
    union all select lower('tiktok_business_' || substr(c.id, 5)) from social.channels c join core.teams tm on tm.id = c.team_id where upper(tm.name) = 'ADS' and c.id like 'ttn:%'
  ) x
$$;

-- tr_lines: sạch → đọc bảng; dirty / chưa dựng → tính trực tiếp (như 093, chỉ đổi điều kiện loại đơn Ads)
create or replace function sales.tr_lines(p_team text)
returns table (order_id text, sku text, code text, qty numeric, price numeric, status text, ordered_at timestamptz, delivered_at timestamptz,
               staff text, od date, dd date, canc boolean, mat int, cost_price numeric, craft boolean, craft_kind text)
language plpgsql stable
rows 15000
as $$
declare v_ads text[];
begin
  if coalesce((select m.dirty from sales.team_lines_meta m where m.id = 1), true) then
    v_ads := sales.ads_order_tags();
    return query
    with s as materialized (
      select l.* from sales.imported_order_lines l
      join sales.staff_teams t on t.sapo_name = l.staff
      where t.team = p_team and l.order_id not like 'RD%'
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
  else
    return query
    select tl.order_id, tl.sku, tl.code, tl.qty, tl.price, tl.status, tl.ordered_at, tl.delivered_at, tl.staff, tl.od, tl.dd, tl.canc, tl.mat, tl.cost_price, tl.craft, tl.craft_kind
    from sales.team_lines tl where tl.team = p_team;
  end if;
end
$$;

-- Dựng lại các dòng của MỘT team (094)
create or replace function sales.team_lines_part(p_team text)
returns int
language plpgsql
as $$
declare n int; v_ads text[] := sales.ads_order_tags();
begin
  perform pg_advisory_xact_lock(8900003);
  delete from sales.team_lines where team = p_team;
  insert into sales.team_lines
  with s as materialized (
    select l.* from sales.imported_order_lines l
    join sales.staff_teams t on t.sapo_name = l.staff
    where t.team = p_team and l.order_id not like 'RD%'
  )
  select p_team, l.order_id::text, l.sku::text, l.code::text, l.qty::numeric, l.price::numeric, l.status::text, l.ordered_at, l.delivered_at, l.staff::text,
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
  get diagnostics n = row_count;
  return n;
end
$$;

-- Dựng lại các dòng của một team trong khoảng ngày đặt [p_from, p_to) (108)
create or replace function sales.team_lines_part_range(p_team text, p_from date, p_to date)
returns int
language plpgsql
as $$
declare
  n int;
  v_ads text[] := sales.ads_order_tags();
  v_lo timestamptz := coalesce(p_from::timestamp at time zone 'Asia/Ho_Chi_Minh', '-infinity'::timestamptz);
  v_hi timestamptz := coalesce(p_to::timestamp at time zone 'Asia/Ho_Chi_Minh', 'infinity'::timestamptz);
begin
  perform pg_advisory_xact_lock(8900003);
  delete from sales.team_lines where team = p_team and (p_from is null or od >= p_from) and (p_to is null or od < p_to);
  insert into sales.team_lines
  with s as materialized (
    select l.* from sales.imported_order_lines l
    join sales.staff_teams t on t.sapo_name = l.staff
    where t.team = p_team and l.order_id not like 'RD%' and l.ordered_at >= v_lo and l.ordered_at < v_hi
  )
  select p_team, l.order_id::text, l.sku::text, l.code::text, l.qty::numeric, l.price::numeric, l.status::text, l.ordered_at, l.delivered_at, l.staff::text,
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
  get diagnostics n = row_count;
  return n;
end
$$;

-- Gán / đổi team của một Page → bảng đệm QLHH cũ (tr_lines tính trực tiếp cho tới khi dựng lại)
drop trigger if exists team_lines_dirty_channel_team on social.channels;
create trigger team_lines_dirty_channel_team after update of team_id on social.channels
  for each statement execute function sales.mark_team_lines_dirty();

do $$
declare f text;
begin
  foreach f in array array['sales.ads_order_tags()', 'sales.tr_lines(text)', 'sales.team_lines_part(text)', 'sales.team_lines_part_range(text, date, date)'] loop
    execute format('grant execute on function %s to service_role', f);
    execute format('revoke all on function %s from anon, authenticated, public', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
