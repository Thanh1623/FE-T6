"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { attempt } from "@/lib/action-result";
import { TAG, bust } from "@/lib/cache-tags";
import { requireActionUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";
import { revokeAllSessionsFor } from "@/lib/auth-store";
import { viaNest } from "@/lib/nest";

// Mỗi người tự sửa họ tên của mình (vai trò / team / email chỉ Quản lý đổi ở trang Người dùng)
export async function updateOwnProfile(fullName: string) {
  return viaNest("ACCOUNT", "updateOwnProfile", [fullName], () => attempt(async () => {
    const user = await requireActionUser();
    const name = fullName.trim().replace(/\s+/g, " ").slice(0, 80);
    if (name.length < 2) throw new Error("Họ tên tối thiểu 2 ký tự");
    const { error } = await sb.core().from("profiles").update({ full_name: name }).eq("id", user.id);
    if (error) throw new Error(error.message);
    bust(TAG.profiles);
    revalidatePath("/", "layout");   // tên hiện ở thanh bên mọi trang
    return name;
  }));
}

// Khoá mọi refresh token (mọi family) của chính mình — phần "huỷ phiên" của signOutEverywhere, chạy qua Nest.
export async function logoutAll() {
  return viaNest("ACCOUNT", "logoutAll", [], logoutAllLocal);
}
async function logoutAllLocal() {
  const user = await requireActionUser();
  await revokeAllSessionsFor(user.id);
}

// Đăng xuất khỏi mọi thiết bị (huỷ mọi phiên đăng nhập, kể cả phiên này) — thay auth.signOut({scope:"global"}).
export async function signOutEverywhere() {
  await logoutAll();
  const store = await cookies();
  store.delete("nt_at");
  store.delete("nt_rt");
  redirect("/login");
}
