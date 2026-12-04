-- 116: Gỡ FK profiles.id → auth.users(id). CHỈ chạy SAU KHI đã copy xong mật khẩu sang fbtraffic.auth_credentials
-- và đã kiểm tra missing_credentials = 0 (xem scripts/migrate-auth-passwords.mjs). Chạy lại vẫn an toàn.
-- Sau migration này, auth.users không còn là nguồn danh tính — Nest tự cấp JWT, không phụ thuộc Supabase Auth nữa.

alter table fbtraffic.profiles drop constraint if exists profiles_id_fkey;

notify pgrst, 'reload schema';
