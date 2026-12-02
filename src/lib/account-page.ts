import "server-only";
import { getTeams } from "@/lib/pipeline";
import { roleLabel, type CurrentUser } from "@/lib/session";
import { sb, supabaseAdmin } from "@/lib/supabase/admin";

export type AccountPagePayload = {
  fullName: string;
  rows: { label: string; value: string }[];
};

const dt = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—";

/** Page payload for `/account`. */
export async function localAccountPage(user: CurrentUser): Promise<AccountPagePayload> {
  const [teams, { data: profile }, { data: auth }] = await Promise.all([
    getTeams(),
    sb.core().from("profiles").select("created_at").eq("id", user.id).maybeSingle(),
    supabaseAdmin().auth.admin.getUserById(user.id),
  ]);
  const team = user.team_id ? teams.find((t) => t.id === user.team_id)?.name ?? null : null;
  return {
    fullName: user.full_name,
    rows: [
      { label: "Email", value: user.email },
      { label: "Vai trò", value: roleLabel(user.role, team) },
      { label: "Team", value: team ? `${team}${user.is_team_lead ? " · trưởng team" : ""}` : "Chưa có team" },
      { label: "Tham gia", value: dt(profile?.created_at as string | undefined) },
      { label: "Đăng nhập gần nhất", value: dt(auth?.user?.last_sign_in_at) },
    ],
  };
}
