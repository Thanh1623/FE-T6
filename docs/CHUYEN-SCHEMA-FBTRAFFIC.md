# Chuyển 5 schema về một schema `fbtraffic` (migration 113)

Mục đích: đưa dữ liệu về Supabase Pro DÙNG CHUNG với dự án khác — chỉ một schema riêng của dự án này.

## Đã kiểm gì trước
- Bản sao dựng từ chính các migration 001–112 (PGlite): chạy 113 → cấu trúc (63 bảng, view, 11 dãy số, 71 hàm, 38 trigger, RLS, quyền) và KẾT QUẢ gọi thử 63 hàm giống hệt trước; chạy lại 113 lần hai thì bỏ qua; chạy `supabase/rollback/113_rollback_single_schema.sql` đưa về đúng như cũ.
- Database thật: 71 hàm, 38 trigger, mọi bảng đều RLS, schema chỉ cấp cho service_role; mọi hàm gọi bảng bằng tên đầy đủ (search_path rỗng) và mọi tham chiếu tên schema đều trỏ tới đối tượng có thật.

## Cách chạy (vào giờ vắng; web lỗi khoảng 3–5 phút)
0. Trước: tạm tắt 4 workflow GitHub (sync / evaluate / summary / videos) hoặc chọn giờ không trùng lịch (06:20, 18:20, 00:45 giờ VN). Đã push code có biến `DB_SCHEMA` (vẫn chạy bình thường khi chưa đặt).
1. Supabase SQL Editor: dán và chạy `supabase/migrations/113_single_schema_fbtraffic.sql` (vài giây). Thấy `NOTICE: 113: đã chuyển … ` là xong.
2. Chạy tiếp (cho API thấy schema mới):
   `alter role authenticator set pgrst.db_schemas = 'public, graphql_public, fbtraffic';`  rồi  `notify pgrst, 'reload config'; notify pgrst, 'reload schema';`
3. Vercel → Environment Variables → `DB_SCHEMA = fbtraffic` (Production + Preview) → Redeploy. Máy local: thêm `DB_SCHEMA=fbtraffic` vào `.env.local`.
4. Kiểm tra: mở web, QLHH, SPU; gọi `/api/cron/spu-summary?check=1` (đối chiếu bảng tổng hợp); bật lại workflow.

## Quay lại nếu có sự cố
Chạy `supabase/rollback/113_rollback_single_schema.sql`, trả `pgrst.db_schemas` về `public, graphql_public, core, social, sales, rnd`, bỏ biến `DB_SCHEMA` trên Vercel và deploy lại. Dữ liệu ghi mới giữa chừng không mất (chỉ đổi chỗ bảng).

## Dọn thêm
`supabase/migrations/114_drop_aibos.sql`: xoá schema `aibos` (tạo nhầm) và các bảng / view / hàm `public.tiktok_*` (không thuộc dự án này, đã xác nhận 3/12/2026).

## Trạng thái
- 3/12/2026: 113 đã chạy trên database thật (64 bảng, 4 view, 11 dãy số, 71 hàm, 38 trigger ở `fbtraffic`; dữ liệu nguyên vẹn).

## Lưu ý khi chuyển sang project Pro dùng chung
- Tài khoản đăng nhập (`auth.users`) là của project; `core.profiles` liên kết tới `auth.users(id)` nên phải đưa cả tài khoản (cùng id) hoặc ánh xạ lại.
- Khoá `service_role` của project dùng chung truy cập được mọi schema (cả dự án khác).
- Bảng dựng lại được có thể bỏ qua khi sao chép dữ liệu: `team_lines`, `team_lines_dirty`, `video_daily`, `video_fact`, `spu_summary`, `spu_sales_daily`, `spu_video_daily`, `spu_daily_stats`, `video_code_teams` (rồi gọi `select fbtraffic.refresh_team_lines(true)` và các lệnh làm mới SPU).
- Ảnh R&D nằm ở Cloudinary (giữ nguyên biến `CLOUDINARY_URL`); bucket `rnd-images` chỉ còn 2 file cũ.
