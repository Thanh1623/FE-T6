import "server-only";
import bcrypt from "bcryptjs";
import { sb } from "@/lib/supabase/admin";

// Lưu/xác minh mật khẩu + thu hồi phiên cho auth tự làm ở Nest (bcrypt + JWT) — thay Supabase Auth
// (xem migration 115, docs AGENTS.md "Auth & Roles"). Dùng ở cả FE (local fallback) và Nest (bundle qua
// packages/ncptsp-core) — business logic viết MỘT LẦN ở đây, không lặp lại trong Nest TypeScript thuần.
const COST = 12;

export async function createCredential(userId: string, password: string): Promise<void> {
  const password_hash = await bcrypt.hash(password, COST);
  const { error } = await sb.core().from("auth_credentials").insert({ user_id: userId, password_hash });
  if (error) throw new Error(error.message);
}

// Cấp lại mật khẩu (admin) hoặc tự đổi mật khẩu (chính mình) — cùng một hàm, không kiểm mật khẩu cũ
// (giữ đúng hành vi cũ của supabase.auth.updateUser({password}): tin vào access token đang có, không
// bắt nhập lại mật khẩu hiện tại).
export async function setPassword(userId: string, password: string): Promise<void> {
  const password_hash = await bcrypt.hash(password, COST);
  const { error } = await sb.core().from("auth_credentials").upsert(
    { user_id: userId, password_hash, updated_at: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
}

export async function deleteCredential(userId: string): Promise<void> {
  await sb.core().from("auth_credentials").delete().eq("user_id", userId);
}

// Đăng xuất mọi thiết bị của một user: khoá mọi refresh token (mọi family) — thay auth.admin.signOut(id).
export async function revokeAllSessionsFor(userId: string): Promise<void> {
  await sb.core().from("auth_refresh_tokens").update({ revoked_at: new Date().toISOString() }).eq("user_id", userId);
}
