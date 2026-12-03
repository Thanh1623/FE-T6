-- 110: Đơn đã chuyển sang KHÂU GIAO HÀNG không còn tính là "chưa giao" / "thiếu hàng" (QLHH). CHẠY TAY trong Supabase SQL Editor, SAU 109 và SAU KHI bản code mới đã deploy. Chạy lại vẫn an toàn.
-- Trước đây chỉ tách "Đã hoàn hàng" (087); đơn Chờ lấy hàng, Đã lấy hàng, Đang giao hàng, Chờ giao lại, đang hoàn vẫn bị xếp "Còn hàng, chưa giao" / "Thiếu hàng".
-- Nay, dòng CHƯA có ngày giao của đơn có trạng thái giao hàng:
--   p = Chờ lấy hàng · l = Đã lấy hàng · g = Đang giao hàng · w = Chờ giao lại · r = Đã hoàn / Đang hoàn / Chờ xác nhận hoàn hàng
-- Các đơn này KHÔNG tính vào "chưa giao", "thiếu hàng để giao". Về tồn kho: riêng Chờ lấy hàng (hàng còn trong kho) VẪN GIỮ tồn — được trừ trước mọi đơn chưa giao khác, kể cả đơn đặt sớm hơn;
-- các trạng thái còn lại (hàng đã rời kho / hoàn) không giữ tồn.
-- Doanh thu, số đơn, SL bán, SL đã giao KHÔNG đổi. Bảng đơn chế tác KHÔNG đổi.

create or replace function sales.ship_stage(p_status text)
returns text
language sql immutable
as $$
  select case
    when p_status ilike 'đã hoàn hàng' or p_status ilike 'đang hoàn hàng' or p_status ilike 'chờ xác nhận hoàn%' then 'r'
    when p_status ilike 'chờ lấy hàng' then 'p'
    when p_status ilike 'đã lấy hàng' then 'l'
    when p_status ilike 'đang giao hàng' then 'g'
    when p_status ilike 'chờ giao lại' then 'w'
  end
$$;

create index if not exists imported_order_lines_ship_open_idx on sales.imported_order_lines (order_id, updated_at desc) include (ship_status)
  where delivered_at is null and ship_status is not null;

-- Khâu giao hàng của từng đơn (lấy dòng cập nhật mới nhất); đơn không ở khâu nào thì không có mặt
create or replace function sales.order_ship_stage()
returns table (order_id text, stage text)
language sql stable
as $$
  select x.order_id, x.stage from (
    select distinct on (l.order_id) l.order_id, sales.ship_stage(l.ship_status) as stage
    from sales.imported_order_lines l
    where l.delivered_at is null and l.ship_status is not null
    order by l.order_id, l.updated_at desc
  ) x
  where x.stage is not null
$$;

-- Dòng sản phẩm: [ngày đặt, mã đơn, SPU, SKU, tên, SL, trạng thái, số ngày, trả hàng]
--   trạng thái d = đã giao, p / l / g / w / r = khâu giao hàng (trên), m = đang chế tác, c = còn hàng chưa giao, t = thiếu hàng
create or replace function sales.tr_order_list(p_team text, p_from date, p_to date)
returns jsonb
language sql stable
as $$
  with m as (select run_id from sales.spu_summary_meta limit 1),
  sh as (select * from sales.order_ship_stage()),
  b as (select tl.*, case when tl.delivered_at is null then sh.stage end as stage
        from sales.tr_lines(p_team) tl left join sh on sh.order_id = tl.order_id
        where tl.od between p_from and p_to and not tl.canc and tl.price > 0),
  rs as (select order_id, max(case when return_status ilike 'đang trả%' then 1 when return_status ilike '%một phần%' then 2 when return_status ilike '%toàn bộ%' then 3 else 0 end) k
         from sales.imported_order_lines where return_status is not null and return_status not ilike 'không có%' group by order_id),
  stk as (select sku, sum(stock) stock from sales.inventory_stock group by sku),
  x as (
    select b.*, coalesce(k.name, s.name, b.code) nm, coalesce(stk.stock, 0) stock,
           sum(case when b.delivered_at is null and (b.stage is null or b.stage = 'p') then b.qty else 0 end)
             over (partition by b.sku order by (b.stage is distinct from 'p'), b.ordered_at, b.order_id rows between unbounded preceding and current row) cum   -- Chờ lấy hàng giữ tồn trước
    from b left join sales.inventory_skus k on k.sku = b.sku
           left join sales.spu_summary s on s.code = b.code and s.run_id = (select run_id from m)
           left join stk on stk.sku = b.sku)
  select coalesce(jsonb_agg(jsonb_build_array(
      od, order_id, code, sku, left(nm, 90), qty::int,
      case when delivered_at is not null then 'd' when stage is not null then stage when code ilike 'MATRUNG%' then 'm' when cum <= stock then 'c' else 't' end,
      case when delivered_at is not null then dd - od else greatest((now() at time zone 'Asia/Ho_Chi_Minh')::date - od, 0) end,
      case (select k from rs where rs.order_id = x.order_id) when 1 then 'i' when 2 then 'p' when 3 then 'f' else '' end)
    order by od desc, order_id desc), '[]'::jsonb)
  from x
$$;

-- Số liệu "hiện tại" của team: chưa giao / thiếu hàng để giao bỏ mọi đơn đã ở khâu giao hàng; số thiếu tính trên tồn CÒN LẠI sau khi trừ hàng đang giữ cho đơn Chờ lấy hàng.
-- (phần đơn chế tác giữ nguyên như 087)
create or replace function sales.tr_current(p_team text, p_from date default null)
returns jsonb
language sql stable
as $$
  with m as (select run_id from sales.spu_summary_meta limit 1),
  sh as (select * from sales.order_ship_stage()),
  base as (select * from sales.tr_lines(p_team) where od >= coalesce(p_from, current_date - 60)),
  plain as (select base.* from base left join sh on sh.order_id = base.order_id
            where not craft and not canc and price > 0 and delivered_at is null and sh.order_id is null),
  hold as (   -- hàng đang giữ trong kho cho đơn Chờ lấy hàng
    select base.code, sum(base.qty) q from base join sh on sh.order_id = base.order_id and sh.stage = 'p'
    where not craft and not canc and price > 0 and delivered_at is null group by base.code),
  ordr as (   -- mỗi đơn chế tác (chưa huỷ) trong kỳ: còn mã trung gian (making), đã xong chưa giao, hay đã giao
    select order_id, coalesce(max(craft_kind), 'bac') kind, bool_or(code ilike 'MATRUNG%' and price > 0) making, bool_or(delivered_at is not null) delivered,
           max(status) st, min(ordered_at) oa
    from base where craft and not canc group by order_id),
  pend as (
    select p.code, sum(p.qty) pend, sum(p.qty) filter (where p.ordered_at < now() - interval '7 days') pend7,
           coalesce(s.stock_total, 0) stock, coalesce(s.incoming, 0) incoming, left(coalesce(s.name, ''), 80) name
    from plain p left join sales.spu_summary s on s.code = p.code and s.run_id = (select run_id from m)
    group by p.code, s.stock_total, s.incoming, s.name),
  lack as (   -- thiếu = cần giao − tồn còn dùng được (tồn trừ hàng đang giữ, không âm thêm vì phần giữ)
    select pend.*, pend.pend - greatest(pend.stock - coalesce(hold.q, 0), least(pend.stock, 0)) as short
    from pend left join hold on hold.code = pend.code)
  select jsonb_build_object(
    'pending_qty', (select coalesce(sum(qty), 0) from plain),
    'pending_over7', (select coalesce(sum(qty) filter (where ordered_at < now() - interval '7 days'), 0) from plain),
    'chetac', (select coalesce(jsonb_agg(x order by k), '[]'::jsonb) from (
        select kind k, jsonb_build_object('kind', case kind when 'vang' then 'Vàng' else 'Bạc' end,
          'orders', count(*) filter (where making), 'running', count(*) filter (where making and st = 'Đang giao dịch'),
          'booked', count(*) filter (where making and st = 'Đặt hàng'), 'archived', count(*) filter (where making and st = 'Đã lưu trữ'),
          'over14', count(*) filter (where making and oa < now() - interval '14 days'),
          'ready', count(*) filter (where not making and not delivered), 'done', count(*) filter (where delivered)) x
        from ordr group by kind) z),
    'short', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'pending', pend, 'pending7', coalesce(pend7, 0), 'stock', stock, 'incoming', incoming, 'short', short) order by short desc, pend desc), '[]'::jsonb)
              from lack where short > 0)
  )
$$;

-- Thẻ Đơn hàng (075) + moved_orders / moved_qty: đơn / sản phẩm chưa có ngày giao nhưng đã ở khâu giao hàng, để "chưa giao" và "còn thiếu" trừ ra
create or replace function sales.tr_orders(p_team text, p_from date, p_to date)
returns jsonb
language sql stable
as $$
  with sh as (select * from sales.order_ship_stage()),
  b as (select tl.*, sh.stage from sales.tr_lines(p_team) tl left join sh on sh.order_id = tl.order_id where tl.od between p_from and p_to),
  o as (
    select order_id, staff, min(od) od, bool_and(canc) canc, max(status) st,
           coalesce(sum(qty) filter (where price > 0 and not canc), 0) qp,
           coalesce(sum(qty) filter (where price > 0 and not canc and delivered_at is not null), 0) qd,
           coalesce(sum(qty) filter (where price > 0 and not canc and delivered_at is null and stage is not null), 0) qm,
           bool_or(delivered_at is not null) dl,
           bool_or(stage is not null) mv,
           extract(epoch from (max(delivered_at) - min(ordered_at))) / 86400 days
    from b group by order_id, staff),
  days as (select d::date d from generate_series(p_from, p_to, interval '1 day') d),
  per_day as (
    select days.d, coalesce(sum(o.qp), 0) q, count(o.order_id) filter (where not o.canc) orders, count(o.order_id) filter (where o.canc) canc
    from days left join o on o.od = days.d group by days.d),
  per_staff as (
    select staff, count(*) filter (where not canc) orders, coalesce(sum(qp), 0) qty, count(*) filter (where dl) delivered_orders, count(*) filter (where canc) cancelled
    from o group by staff)
  select jsonb_build_object(
    'orders', (select count(*) from o where not canc),
    'qty', (select coalesce(sum(qp), 0) from o),
    'delivered_qty', (select coalesce(sum(qd), 0) from o),
    'moved_qty', (select coalesce(sum(qm), 0) from o),
    'moved_orders', (select count(*) from o where not canc and not dl and mv),
    'cancelled', (select count(*) from o where canc),
    'delivered_orders', (select count(*) from o where dl),
    'avg_days', (select round(avg(days)::numeric, 1) from o where dl),
    'st', jsonb_build_object(
      'done', (select count(*) from o where not canc and st = 'Đã hoàn thành'),
      'running', (select count(*) from o where not canc and st = 'Đang giao dịch'),
      'booked', (select count(*) from o where not canc and st = 'Đặt hàng'),
      'archived', (select count(*) from o where not canc and st = 'Đã lưu trữ')),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'q', q, 'o', orders, 'c', canc) order by d), '[]'::jsonb) from per_day),
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('name', staff, 'orders', orders, 'qty', qty, 'delivered_orders', delivered_orders, 'cancelled', cancelled) order by orders desc, staff), '[]'::jsonb) from per_staff)
  )
$$;

-- Thống kê SPU team bán (083) + phần tử thứ 8: SL đang ở khâu giao hàng / hoàn, để "SL còn thiếu" trừ ra
create or replace function sales.tr_spu_list(p_team text, p_from date, p_to date)
returns jsonb
language sql stable
as $$
  with m as (select run_id from sales.spu_summary_meta limit 1),
  sh as (select * from sales.order_ship_stage()),
  b as (select coalesce(al.new_code, tl.code) code, tl.qty, tl.delivered_at, sh.stage
        from sales.tr_lines(p_team) tl left join sales.spu_aliases al on al.old_code = upper(tl.code)
             left join sh on sh.order_id = tl.order_id
        where tl.od between p_from and p_to and not tl.canc and tl.price > 0),
  a as (select code, sum(qty)::int sold, coalesce(sum(qty) filter (where delivered_at is not null), 0)::int deliv,
               coalesce(sum(qty) filter (where delivered_at is null and stage is not null), 0)::int moved from b group by code),
  v as (select code, sum(videos)::int videos from sales.spu_video_daily
        where team = p_team and run_id = (select run_id from m) and day between p_from and p_to group by code)
  select coalesce(jsonb_agg(jsonb_build_array(
      a.code, left(coalesce(s.name, (select k.name from sales.inventory_skus k where k.code = a.code limit 1), a.code), 90), a.sold, a.deliv, coalesce(v.videos, 0), coalesce(s.stock_total, 0), s.sold30, a.moved)
    order by a.sold desc, a.code), '[]'::jsonb)
  from a left join sales.spu_summary s on s.code = a.code and s.run_id = (select run_id from m)
         left join v on v.code = a.code
$$;

do $$
declare f text;
begin
  foreach f in array array['sales.ship_stage(text)', 'sales.order_ship_stage()', 'sales.tr_order_list(text, date, date)', 'sales.tr_current(text, date)',
                           'sales.tr_orders(text, date, date)', 'sales.tr_spu_list(text, date, date)'] loop
    execute format('grant execute on function %s to service_role', f);
    execute format('revoke all on function %s from anon, authenticated, public', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
