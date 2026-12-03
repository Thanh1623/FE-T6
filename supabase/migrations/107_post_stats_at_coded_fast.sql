-- 107: sửa social.post_stats_at_coded (migration 106) — bản 106 hay vượt giới hạn 8 giây của kết nối API khi bộ nhớ đệm database nguội.
--
-- Đo 25/11/2026: bản 106 lần đầu chạy 11,3 giây (đọc nguội bảng social.posts 102 MB để lọc bài có mã), lần sau 0,6 giây. Bước chấm điểm gọi hàm này lúc
-- database nguội → "statement timeout" → ứng dụng rơi về cách cũ (44 lệnh gọi post_stats_at) và bị treo ở đó tới hết giới hạn 300 giây của hàm Vercel.
-- Bản mới KHÔNG đụng bảng social.posts: chỉ đọc social.post_daily (24 MB, luôn nằm trong bộ nhớ) → 0,7 giây ngay cả khi nguội.
-- Hàm trả ảnh chụp mới nhất ≤ p_day của MỌI bài có ảnh chụp (~15.200 bài, trong đó ~8.000 bài có mã); ứng dụng tự lọc đúng bài cần.
-- Đối chiếu bản 106: 8.017 bài có mã, giống hệt 100%, 0 lệch. Chạy lại được.

create or replace function social.post_stats_at_coded(p_day date)
returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'post_id', s.post_id, 'day', s.date, 'views', s.views, 'viewers', s.viewers, 'reactions', s.reactions, 'clicks', s.clicks)), '[]'::jsonb)
  from (
    select distinct on (d.post_id) d.post_id, d.date, d.views, d.viewers, d.reactions, d.clicks
    from social.post_daily d
    where d.date <= p_day
    order by d.post_id, d.date desc
  ) s
$$;

revoke execute on function social.post_stats_at_coded(date) from public, anon, authenticated;
grant execute on function social.post_stats_at_coded(date) to service_role;
notify pgrst, 'reload schema';
