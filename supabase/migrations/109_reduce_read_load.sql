-- 109: GIẢM TẢI ĐỌC / GHI số bán. CHẠY TAY trong Supabase SQL Editor, SAU 108. Chạy lại vẫn an toàn. Chưa chạy thì code vẫn chạy theo đường cũ.
-- Vì sao (đo 27/11/2026): máy database yếu, lỗi 57014 (quá 8 giây) dồn dập khi nhiều truy vấn nặng chạy cùng lúc.
--   • Đọc số bán phải lấy từng trang 1.000 dòng, 6 trang song song, mỗi trang database lại lọc + sắp xếp lại từ đầu.
--   • sales.spu_order_groups trả dạng bảng nên MỖI TRANG kết quả là một lần tính lại cả hàm.
--   • Nhập lại file đơn hàng ghi đè mọi dòng (106 nghìn dòng đã bị cập nhật 1,03 triệu lượt), kể cả đơn không đổi.

-- 1) Số bán theo (mã, ngày, nguồn, tag Page, trạng thái) — MỘT lượt gọi trả cả kết quả.
--    page_tags chỉ giữ những tag có thể là Page / kênh TikTok (giữ nguyên thứ tự). Quy tắc chọn Page, đổi nguồn → kênh, bỏ đơn huỷ VẪN nằm ở code (lib/daily-sales).
--    p_to là mốc KHÔNG gồm. p_codes = null → mọi mã. Trả mảng: [code, ngày, nguồn, tag Page, trạng thái, SL, doanh thu]
create or replace function sales.order_sales_json(p_codes text[], p_from timestamptz, p_to timestamptz)
returns jsonb
language sql stable
as $$
  with l as (
    select code, ordered_at, qty, price, status, source, tags from sales.imported_order_lines
      where p_codes is null and price > 0 and ordered_at >= p_from and ordered_at < p_to
    union all
    select code, ordered_at, qty, price, status, source, tags from sales.imported_order_lines
      where p_codes is not null and code = any(p_codes) and price > 0 and ordered_at >= p_from and ordered_at < p_to
  ),
  g as (
    select l.code,
           (l.ordered_at at time zone 'Asia/Ho_Chi_Minh')::date as day,
           l.source,
           case when l.tags is null then null else
             (select string_agg(t.v, ',' order by t.i) from unnest(string_to_array(l.tags, ',')) with ordinality t(v, i)
               where t.v ~* '^[\s ﻿]*((page_id_)?[0-9]{6,}|tiktok_business_)') end as page_tags,   -- lọc RỘNG, giữ nguyên chữ: code cắt khoảng trắng và áp đúng quy tắc
           l.status,
           sum(l.qty) as qty,
           sum(l.price * l.qty) as revenue
    from l
    group by 1, 2, 3, 4, 5
  )
  select coalesce(jsonb_agg(jsonb_build_array(code, day, source, page_tags, status, qty, revenue) order by day, code), '[]'::jsonb) from g
$$;

-- 2) Bản "một lượt gọi" của sales.spu_order_groups (047): hàm cũ chạy đúng MỘT lần thay vì một lần mỗi trang.
--    Trả mảng: [code, ngày, nhân viên, tags, trạng thái, SL, số dòng]
create or replace function sales.spu_order_groups_json(p_since timestamptz)
returns jsonb
language sql stable
as $$
  select coalesce(jsonb_agg(jsonb_build_array(g.code, g.day, g.staff, g.tags, g.status, g.qty, g.lines)), '[]'::jsonb)
  from sales.spu_order_groups(p_since) g
$$;

-- 3) Mốc "nhập xong" của mỗi lần nhập file. Có cột này code mới BỎ QUA đơn không đổi khi nhập lại; giờ "Đơn hàng cập nhật lúc …" ở QLHH tính theo mốc này
--    (không thì nhập lại file không có gì mới sẽ làm giờ đứng yên, tưởng nhập chưa vào).
alter table sales.sales_imports add column if not exists done_at timestamptz;

create or replace function sales.tr_extra(p_team text)
returns jsonb
language sql stable
as $$
  with m as (select run_id, refreshed_at from sales.spu_summary_meta limit 1),
  codes as (select distinct code from sales.spu_sales_daily where team = p_team and run_id = (select run_id from m) and day > current_date - 30),
  r as (select r.po, r.received_on from sales.stock_receipts r join sales.inventory_skus k on k.sku = r.sku where k.code in (select code from codes))
  select jsonb_build_object(
    'receipts_today', (select count(distinct po) from r where received_on = (now() at time zone 'Asia/Ho_Chi_Minh')::date),
    'last_receipt', (select max(received_on) from r),
    'orders_at', greatest((select max(updated_at) from sales.imported_order_lines), (select max(done_at) from sales.sales_imports)),
    'summary_at', (select refreshed_at from m)
  )
$$;

grant execute on function sales.order_sales_json(text[], timestamptz, timestamptz) to service_role;
grant execute on function sales.spu_order_groups_json(timestamptz) to service_role;
grant execute on function sales.tr_extra(text) to service_role;
revoke all on function sales.order_sales_json(text[], timestamptz, timestamptz) from anon, authenticated, public;
revoke all on function sales.spu_order_groups_json(timestamptz) from anon, authenticated, public;
revoke all on function sales.tr_extra(text) from anon, authenticated, public;
notify pgrst, 'reload schema';
