/** Worker/Nest bundle — predicates thật từ user; profileNames đọc DB. Không cookie. */

import { AsyncLocalStorage } from "node:async_hooks";

import { sb } from "../../../src/lib/supabase/admin";
import { normalizeRole, ROLE_LABELS, roleLabel, type Role } from "../../../src/lib/roles";

export type { Role };
export { ROLE_LABELS, roleLabel, normalizeRole };

export type CurrentUser = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  team_id: string | null;
  is_team_lead: boolean;
  team2_id: string | null;
};

/** Nest mutation runner sets this so bundled `requireActionUser` matches Next. */
export const mutUserAls = new AsyncLocalStorage<CurrentUser>();

export async function getCurrentUser(): Promise<CurrentUser | null> {
  return mutUserAls.getStore() ?? null;
}

export async function requireActionUser(roles?: Role[]): Promise<CurrentUser> {
  const user = mutUserAls.getStore();
  if (!user) throw new Error("Chưa đăng nhập");
  if (roles && !roles.includes(user.role)) throw new Error("Bạn không có quyền thực hiện thao tác này");
  return user;
}

export const canSeeProfit = (u: CurrentUser) => u.role === "admin";

export const inTeam = (
  u: Pick<CurrentUser, "team_id" | "team2_id">,
  teamId: string | null,
) => !!teamId && (teamId === u.team_id || teamId === u.team2_id);

export const canApprove = (u: CurrentUser, productTeamId: string | null) =>
  u.role === "admin" || (u.is_team_lead && (!productTeamId || inTeam(u, productTeamId)));

export const isRndEditor = (u: CurrentUser) => u.role === "admin" || u.role === "rnd";

export async function profileNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter(Boolean) as string[])];
  if (!unique.length) return new Map<string, string>();
  const { data } = await sb.core().from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id as string, p.full_name as string]));
}
