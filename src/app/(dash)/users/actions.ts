"use server";

import { attempt } from "@/lib/action-result";
import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireActionUser } from "@/lib/session";
import { TAG, bust } from "@/lib/cache-tags";
import { ROLES, type Role } from "@/lib/roles";
import { sb } from "@/lib/supabase/admin";
import { createCredential, deleteCredential, revokeAllSessionsFor, setPassword } from "@/lib/auth-store";
import { viaNest } from "@/lib/nest";

const tempPassword = () => randomBytes(9).toString("base64url");

export type UserFormState = { error?: string; created?: { email: string; password: string } };

export async function createUser(_: UserFormState, form: FormData): Promise<UserFormState> {
  return viaNest("USERS", "createUser", [_, form], () => createUserLocal(_, form));
}
async function createUserLocal(_: UserFormState, form: FormData): Promise<UserFormState> {
  await requireActionUser(["admin"]);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const fullName = String(form.get("full_name") ?? "").trim();
  const role = String(form.get("role") ?? "") as Role;
  const teamId = String(form.get("team_id") ?? "") || null;
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Email không hợp lệ" };
  if (!fullName) return { error: "Thiếu họ tên" };
  if (!ROLES.includes(role)) return { error: "Vai trò không hợp lệ" };

  const password = tempPassword();
  const id = randomUUID();
  const row = { id, email, full_name: fullName, role, ...(teamId ? { team_id: teamId } : {}) };
  // Tài khoản do Quản lý tạo = đã duyệt (approved_at, migration 037); chưa chạy migration → thử lại không có cột đó
  let { error: e2 } = await sb.core().from("profiles").insert({ ...row, approved_at: new Date().toISOString() });
  if (e2?.code === "PGRST204" || e2?.code === "42703") ({ error: e2 } = await sb.core().from("profiles").insert(row));
  if (e2) return { error: e2.code === "23505" ? "Email này đã có tài khoản" : e2.message };

  try {
    await createCredential(id, password);
  } catch (e) {
    await sb.core().from("profiles").delete().eq("id", id);   // không để tài khoản mồ côi
    return { error: e instanceof Error ? e.message : "Không tạo được mật khẩu" };
  }
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
  return { created: { email, password } };
}

export async function updateUser(id: string, patch: { full_name?: string; role?: Role; is_active?: boolean; team_id?: string | null; is_team_lead?: boolean; team2_id?: string | null }) {
  return viaNest("USERS", "updateUser", [id, patch], () => updateUserLocal(id, patch));
}
async function updateUserLocal(id: string, patch: { full_name?: string; role?: Role; is_active?: boolean; team_id?: string | null; is_team_lead?: boolean; team2_id?: string | null }) {
  const me = await requireActionUser(["admin"]);
  if (id === me.id && (patch.is_active === false || (patch.role && patch.role !== "admin"))) {
    throw new Error("Không thể tự khoá hoặc tự bỏ quyền Quản lý của chính mình");
  }
  if (patch.full_name !== undefined) {
    const fn = patch.full_name.trim();
    if (!fn) throw new Error("Họ tên không được để trống");
    patch.full_name = fn;
  }
  if (patch.role && !ROLES.includes(patch.role)) throw new Error("Vai trò không hợp lệ");
  if (patch.team2_id !== undefined && patch.team2_id && patch.team2_id === patch.team_id) patch.team2_id = null;   // team 2 trùng team chính → bỏ
  const now = new Date().toISOString();
  // Mở khoá / duyệt (is_active = true) → ghi approved_at; chưa chạy migration 037 → thử lại không có cột đó
  let { error } = await sb.core().from("profiles").update({ ...patch, ...(patch.is_active === true ? { approved_at: now } : {}), updated_at: now }).eq("id", id);
  if (error && patch.is_active === true && (error.code === "PGRST204" || error.code === "42703")) ({ error } = await sb.core().from("profiles").update({ ...patch, updated_at: now }).eq("id", id));
  if (error && "team2_id" in patch && /team2_id/.test(error.message)) throw new Error("Chưa chạy migration 100 (Team 2) trong Supabase");
  if (error) throw new Error(error.message);
  // Khoá → đăng xuất mọi phiên đang mở (thay auth.admin.signOut(id))
  if (patch.is_active === false) await revokeAllSessionsFor(id).catch(() => {});
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}

// Từ chối đăng ký: xoá hẳn tài khoản CHỜ DUYỆT (đang khoá + chưa từng đăng nhập) — không xoá được tài khoản đã dùng
export async function rejectUser(id: string) {
  return viaNest("USERS", "rejectUser", [id], () => rejectUserLocal(id));
}
async function rejectUserLocal(id: string) {
  await requireActionUser(["admin"]);
  let { data: p } = await sb.core().from("profiles").select("is_active, approved_at").eq("id", id).maybeSingle();
  if (!p) ({ data: p } = (await sb.core().from("profiles").select("is_active").eq("id", id).maybeSingle()) as never);   // chưa chạy migration 037: không có cột approved_at
  // Chờ duyệt = chưa từng được duyệt (đăng nhập thử không làm mất tư cách chờ duyệt); chưa chạy migration 037 → coi như chưa duyệt
  const approvedBefore = p && "approved_at" in p ? !!p.approved_at : false;
  if (!p || p.is_active || approvedBefore) throw new Error("Chỉ từ chối được tài khoản đang chờ duyệt");
  await deleteCredential(id);
  const { error } = await sb.core().from("profiles").delete().eq("id", id);   // auth_credentials / auth_refresh_tokens xoá theo (cascade)
  if (error) throw new Error(error.message);
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}

// Trả { ok, data } / { error } (xem lib/action-result) — Next giấu lỗi ném ra từ server action nên nút "Cấp lại mật khẩu" từng im lặng khi lỗi
export async function resetPassword(id: string) {
  return viaNest("USERS", "resetPassword", [id], () => attempt(async () => {
    await requireActionUser(["admin"]);
    const password = tempPassword();
    await setPassword(id, password);
    return password;
  }));
}

export type PwState = { error?: string; ok?: boolean };

// Mỗi người tự đổi mật khẩu của mình (không kiểm mật khẩu cũ — giữ đúng hành vi cũ)
export async function changeOwnPassword(_: PwState, form: FormData): Promise<PwState> {
  return viaNest("USERS", "changeOwnPassword", [_, form], () => changeOwnPasswordLocal(_, form));
}
async function changeOwnPasswordLocal(_: PwState, form: FormData): Promise<PwState> {
  const user = await requireActionUser();
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) return { error: "Mật khẩu tối thiểu 8 ký tự" };
  if (pw !== String(form.get("confirm") ?? "")) return { error: "Hai mật khẩu không khớp" };
  try {
    await setPassword(user.id, pw);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Không đổi được mật khẩu" };
  }
  return { ok: true };
}

// ---------- Team (dùng chung cho R&D và phân Page sau này) ----------

export async function saveTeam(id: string | null, name: string, isActive = true) {
  return viaNest("USERS", "saveTeam", [id, name, isActive], () => saveTeamLocal(id, name, isActive));
}
async function saveTeamLocal(id: string | null, name: string, isActive = true) {
  await requireActionUser(["admin"]);
  const n = name.trim();
  if (!n) throw new Error("Thiếu tên team");
  const { error } = id
    ? await sb.core().from("teams").update({ name: n, is_active: isActive }).eq("id", id)
    : await sb.core().from("teams").insert({ name: n });
  if (error) throw new Error(error.code === "23505" ? `Team "${n}" đã có` : error.message);
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}
