import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sb } from "@/lib/supabase/admin";

export type { Role } from "@/lib/roles";
import type { Role } from "@/lib/roles";
export { ROLE_LABELS, roleLabel } from "@/lib/roles";

export type CurrentUser = {
  id: string; email: string; full_name: string; role: Role;
  team_id: string | null; is_team_lead: boolean;
  team2_id: string | null;   // team thứ 2 (migration 100) — vd trưởng team kinh doanh kiêm duyệt mẫu R&D (team PT Sản Phẩm)
};

// Người dùng hiện tại (1 lần/request, cache theo request của React). null nếu chưa đăng nhập hoặc tài khoản bị khoá.
// Luôn qua Nest /me — Nest tự ký + verify JWT (xem BE_T6 src/auth), FE không còn giữ secret hay tự đọc profiles.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const { nestGet, nestMeEnabled } = await import("@/lib/nest");
  if (!nestMeEnabled()) {
    throw new Error("USE_NEST_ALL: getCurrentUser cần Nest (/me) — không còn fallback Supabase/local");
  }
  try {
    return await nestGet<CurrentUser>("/me");
  } catch {
    return null;
  }
});

// Trang: chưa đăng nhập → /login; sai vai trò → về trang chủ
export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}

// Server action: ném lỗi thay vì redirect
export async function requireActionUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Chưa đăng nhập");
  if (roles && !roles.includes(user.role)) throw new Error("Bạn không có quyền thực hiện thao tác này");
  return user;
}

// Giá vốn / lợi nhuận là dữ liệu nhạy cảm: chỉ Quản lý
export const canSeeProfit = (u: CurrentUser) => u.role === "admin";

// Duyệt mẫu sưu tầm (→ P0) và duyệt Win (P5): Quản lý, hoặc trưởng team của mẫu (team chính HOẶC team 2 của người đó).
// Mẫu chưa gắn team (vd mã tự động từ hashtag): Quản lý hoặc trưởng team bất kỳ.
export const inTeam = (u: Pick<CurrentUser, "team_id" | "team2_id">, teamId: string | null) => !!teamId && (teamId === u.team_id || teamId === u.team2_id);
export const canApprove = (u: CurrentUser, productTeamId: string | null) =>
  u.role === "admin" || (u.is_team_lead && (!productTeamId || inTeam(u, productTeamId)));

// Nhập/sửa mẫu, đặt xưởng, giao việc 3D/media, duyệt 3D/source
export const isRndEditor = (u: CurrentUser) => u.role === "admin" || u.role === "rnd";

// Tên người theo id (core.profiles). Dùng thay cho nối bảng xuyên schema (rnd → core).
export async function profileNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter(Boolean) as string[])];
  if (!unique.length) return new Map<string, string>();
  const { data } = await sb.core().from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id as string, p.full_name as string]));
}
