"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { TAG, bust } from "@/lib/cache-tags";
import { formStr } from "@/lib/form-str";
import { sb } from "@/lib/supabase/admin";
import { createCredential } from "@/lib/auth-store";

// Tự đăng ký: tạo tài khoản ở trạng thái CHỜ DUYỆT (is_active=false, vai trò thấp nhất). Người đăng ký chọn team của mình;
// Quản lý vào /users để mở khoá, chọn vai trò (và đổi team nếu cần). Chưa duyệt thì đăng nhập vẫn báo "locked" (login/actions.ts).
// CAPTCHA: có TURNSTILE_SECRET_KEY thì kiểm tra token của widget (chưa có → bỏ qua, giống trang đăng nhập).
async function captchaOk(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret, response: token }),
    });
    return !!(await res.json()).success;
  } catch { return false; }
}

export async function register(form: FormData) {
  const { viaNestPublic } = await import("@/lib/nest");
  return viaNestPublic("register", [form], () => registerLocal(form));
}

async function registerLocal(form: FormData) {
  const email = formStr(form, "email").trim().toLowerCase();
  const fullName = formStr(form, "full_name").trim().slice(0, 80);
  const password = formStr(form, "password");
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) redirect("/register?error=email");
  if (!fullName) redirect("/register?error=name");
  const teamId = formStr(form, "team_id");
  const { data: team } = /^[0-9a-f-]{36}$/i.test(teamId) ? await sb.core().from("teams").select("id").eq("id", teamId).eq("is_active", true).maybeSingle() : { data: null };
  if (!team) redirect("/register?error=team");   // chỉ nhận team đang hoạt động (không tin giá trị gửi lên)
  if (password.length < 8) redirect("/register?error=password");
  if (password !== formStr(form, "confirm")) redirect("/register?error=confirm");
  if (!(await captchaOk(formStr(form, "cf-turnstile-response")))) redirect("/register?error=captcha");

  const id = randomUUID();
  const { error } = await sb.core().from("profiles").insert({ id, email, full_name: fullName, role: "media", is_active: false, team_id: team.id });
  if (error) {
    if (error.code !== "23505") redirect("/register?error=fail");   // 23505 = unique_violation (email, xem migration 115)
    // Đăng ký lặp vẫn báo lỗi, nhưng nói rõ nếu lần trước đã thành công và đang chờ duyệt (tránh người dùng tưởng chưa đăng ký được)
    const { data: old } = await sb.core().from("profiles").select("is_active, approved_at").eq("email", email).maybeSingle();
    if (old && !old.is_active && !old.approved_at) redirect("/register?error=pending");
    redirect("/register?error=exists");
  }

  try {
    await createCredential(id, password);
  } catch {
    await sb.core().from("profiles").delete().eq("id", id);   // không để tài khoản mồ côi (có hồ sơ mà không có mật khẩu)
    redirect("/register?error=fail");
  }
  bust(TAG.profiles);
  redirect("/login?registered=1");
}
