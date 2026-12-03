-- 108: dựng bảng đệm đơn hàng của QLHH (sales.team_lines) theo TỪNG TEAM VÀ TỪNG KHOẢNG NGÀY để mỗi lệnh xong dưới giới hạn 8 giây của kết nối API.
--
-- Vì sao (27/11/2026): file đơn hàng đã lên ~106.500 dòng; sales.team_lines_part(p_team) của team lớn (Hồng Ngọc ~17.500 dòng) đọc cả bảng rồi ghi lại
-- ~14.000 dòng trong MỘT lệnh → > 8 giây → "statement timeout" → bảng đệm không bao giờ dựng xong (cũ từ 26/11) → mọi hàm tr_* phải tính trực tiếp,
-- cũng quá giờ → trang /qlhn lỗi 57014. Hàm mới chỉ đọc đơn đặt trong khoảng [p_from, p_to) (dùng chỉ mục theo ordered_at) và chỉ thay đúng các dòng của khoảng đó.
-- Cách tính giống hệt bản 094. Ứng dụng (src/lib/team-lines.ts) tự rơi về hàm cũ nếu chưa chạy file này. CHẠY TAY trong Supabase SQL Editor; chạy lại an toàn.
-- Chạy xong nên gọi một lần:  select sales.refresh_team_lines(true);

create or replace function sales.team_lines_part_range(p_team text, p_from date, p_to date)
returns int
language plpgsql
as $$
declare
  n int;
  -- mốc thời gian theo giờ VN; bỏ trống = không chặn đầu đó. Dùng khoảng đóng-mở [p_from, p_to) nên các đoạn không chồng nhau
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
  where not exists (select 1 from unnest(string_to_array(coalesce(l.tags, ''), ',')) x
                    where lower(trim(x)) in ('page_id_1659994180936411', 'page_huyk - trang sức thiết kế'))
    and not exists (select 1 from sales.imported_order_lines n where n.order_id = l.order_id and n.updated_at > l.updated_at)
    and not exists (select 1 from sales.order_adjust a where a.order_id = l.order_id and a.kind = 'exclude');
  get diagnostics n = row_count;
  return n;
end
$$;

do $$
begin
  execute 'grant execute on function sales.team_lines_part_range(text, date, date) to service_role';
  execute 'revoke all on function sales.team_lines_part_range(text, date, date) from anon, authenticated, public';
end $$;

notify pgrst, 'reload schema';
