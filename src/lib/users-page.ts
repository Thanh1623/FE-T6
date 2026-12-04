import "server-only";
import { getTeams, type Team } from "@/lib/pipeline";
import { normalizeRole, type Role } from "@/lib/roles";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type UsersPageRow = {
  id: string; email: string; full_name: string; role: Role; is_active: boolean;
  approved_at: string | null; team_id: string | null; team2_id: string | null;
  is_team_lead: boolean; created_at: string; last_login_at: string | null;
};

export type UsersPagePayload = {
  meId: string;
  teams: Team[];
  users: UsersPageRow[];
};

/** Page payload for `/users`. admin only. */
export async function localUsersPage(user: CurrentUser): Promise<UsersPagePayload> {
  const [{ data: profiles, error }, teams] = await Promise.all([
    sb.core().from("profiles").select("*").order("created_at"),
    getTeams(),
  ]);
  if (error) throw error;
  return {
    meId: user.id,
    teams,
    users: (profiles ?? []).map((p) => ({
      id: p.id as string,
      email: p.email as string,
      full_name: p.full_name as string,
      role: normalizeRole(p.role),
      is_active: !!p.is_active,
      approved_at: (p.approved_at ?? null) as string | null,
      team_id: (p.team_id ?? null) as string | null,
      team2_id: (p.team2_id ?? null) as string | null,
      is_team_lead: !!p.is_team_lead,
      created_at: p.created_at as string,
      last_login_at: (p.last_login_at ?? null) as string | null,
    })),
  };
}
