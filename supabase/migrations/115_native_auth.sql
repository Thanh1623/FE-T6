-- 115: Bảng cho auth tự làm ở Nest (bcrypt + JWT), thay Supabase Auth. CHẠY TAY trong Supabase SQL Editor. Chạy lại vẫn an toàn.
-- Vì sao (4/12/2026): sắp chuyển dữ liệu sang 1 Supabase project dùng CHUNG với nhiều dự án khác — auth.users là
--   bảng chung toàn project, không tách được theo app. Nest tự cấp JWT + lưu mật khẩu riêng cho app này.
-- password_hash để BẢNG RIÊNG (không phải cột trên profiles): mọi nơi select('*') trên profiles không bao giờ vô
--   tình kéo theo hash. last_login_at nằm thẳng trên profiles (chỉ để hiển thị, không nhạy cảm, cùng tầng approved_at).
-- Việc gỡ FK profiles.id → auth.users(id) nằm ở migration 116 (chạy SAU khi đã copy xong mật khẩu, xem đó để biết thứ tự).
-- unique (email): trước đây auth.users ép email không trùng; bỏ Supabase Auth thì profiles phải tự ép (đã kiểm tra
--   không có email trùng trong dữ liệu hiện tại — select email, count(*) ... having count(*) > 1 → rỗng).

create table if not exists fbtraffic.auth_credentials (
  user_id       uuid primary key references fbtraffic.profiles(id) on delete cascade,
  password_hash text not null,
  updated_at    timestamptz not null default now()
);
alter table fbtraffic.auth_credentials enable row level security;
revoke all on fbtraffic.auth_credentials from public;
grant select, insert, update, delete on fbtraffic.auth_credentials to service_role;

create table if not exists fbtraffic.auth_refresh_tokens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references fbtraffic.profiles(id) on delete cascade,
  family_id   uuid not null,
  token_hash  text not null unique,              -- sha256(refresh token thô), hex — chỉ lưu hash
  revoked_at  timestamptz,
  replaced_by uuid references fbtraffic.auth_refresh_tokens(id) on delete set null,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create index if not exists auth_refresh_tokens_user_id_idx on fbtraffic.auth_refresh_tokens (user_id);
create index if not exists auth_refresh_tokens_family_id_idx on fbtraffic.auth_refresh_tokens (family_id);
alter table fbtraffic.auth_refresh_tokens enable row level security;
revoke all on fbtraffic.auth_refresh_tokens from public;
grant select, insert, update, delete on fbtraffic.auth_refresh_tokens to service_role;

alter table fbtraffic.profiles add column if not exists last_login_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_email_key') then
    alter table fbtraffic.profiles add constraint profiles_email_key unique (email);
  end if;
end $$;

notify pgrst, 'reload schema';
