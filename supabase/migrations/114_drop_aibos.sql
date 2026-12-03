-- 114: DỌN schema không thuộc dự án này khỏi project. CHẠY TAY trong Supabase SQL Editor. Chạy lại vẫn an toàn.
--  • schema "aibos" (14 bảng): tạo nhầm vào dự án này ngày 1/12/2026 (migration "aibos_initial_schema"). Nếu đã xoá rồi thì lệnh dưới không làm gì.
--  • các bảng / view / hàm "tiktok_*" ở schema public (tạo 17/11/2026 bằng migration "tiktok_monitor_*"): không thuộc dự án R&D, code không gọi — bạn đã xác nhận xoá (3/12/2026).
--    Giữ lại public.rls_auto_enable: hàm hệ thống của Supabase ("tự bật RLS cho bảng mới").
-- KHÔNG khôi phục được sau khi xoá. Trước khi chạy có thể xem dữ liệu còn lại:  select * from public.tiktok_accounts; select * from public.tiktok_videos;

drop schema if exists aibos cascade;
drop view if exists public.v_tiktok_velocity;
drop table if exists public.tiktok_alerts, public.tiktok_snapshots, public.tiktok_videos, public.tiktok_accounts, public.tiktok_categories, public.tiktok_runs, public.tiktok_settings;
drop function if exists public.tiktok_detect_alerts();
drop function if exists public.tiktok_ingest(jsonb);
notify pgrst, 'reload schema';
