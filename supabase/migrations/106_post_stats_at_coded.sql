-- 106: social.post_stats_at_coded(p_day) — ảnh chụp MỚI NHẤT (≤ p_day) của MỌI bài có mã SP, trong MỘT lệnh gọi.
--
-- Vì sao: bước chấm điểm (evaluateAll → codeViewsInRange → snapshotsAt) gọi social.post_stats_at(p_post_ids, p_day) cho TOÀN BỘ ~34.800 bài có mã,
-- chia nhóm 800 id → ~44 lệnh gọi × 2 mốc ngày = ~88 lệnh gọi mỗi lượt, mỗi lệnh kèm danh sách 800 id. Trong khi chỉ ~8.200 bài có ảnh chụp
-- (ảnh chụp mới có từ 09/10/2026). Trên Vercel bước này kẹt > 190 giây (25/11/2026) và cả lượt bị cắt ở giới hạn 300 giây → số liệu mẫu đứng yên từ 21/11.
-- Hàm mới trả cả bộ trong MỘT hàng jsonb (không dính giới hạn 1.000 dòng của PostgREST), không cần gửi danh sách id.
-- Ứng dụng tự rơi về cách cũ (post_stats_at theo nhóm) nếu chưa chạy migration này. Chạy lại được.

create or replace function social.post_stats_at_coded(p_day date)
returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'post_id', s.post_id, 'day', s.date, 'views', s.views, 'viewers', s.viewers, 'reactions', s.reactions, 'clicks', s.clicks)), '[]'::jsonb)
  from social.posts p
  cross join lateral (
    select d.post_id, d.date, d.views, d.viewers, d.reactions, d.clicks
    from social.post_daily d
    where d.post_id = p.id and d.date <= p_day
    order by d.date desc
    limit 1
  ) s
  where cardinality(p.product_codes) > 0
$$;

revoke execute on function social.post_stats_at_coded(date) from public, anon, authenticated;
grant execute on function social.post_stats_at_coded(date) to service_role;
notify pgrst, 'reload schema';
