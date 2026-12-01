import "server-only";
import { todayVN } from "@/lib/data";
import { getTeams, type Team } from "@/lib/pipeline";
import { normalizeRole, type Role } from "@/lib/roles";
import { sb } from "@/lib/supabase/admin";
import { teamStats } from "@/lib/team-stats";
import { TT_NAME_PREFIX } from "@/lib/tiktok/name";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

export const TEAM_FREE = "free";
export type TeamTab = "pages" | "members" | "tags" | "connect";

export type TeamChannel = {
  id: string; name: string; platform: string; team_id: string | null; username?: string | null; is_rnd?: boolean;
};
export type TeamMember = { id: string; full_name: string; role: string; team_id: string | null; is_team_lead: boolean };
export type TeamTag = { id: string; name: string; platform: string; raw: string | null; teamId: string; teamName: string };
export type TeamAdminUser = {
  id: string; email: string; full_name: string; role: Role; is_active: boolean;
  team_id: string | null; is_team_lead: boolean;
};
export type TeamRail = { id: string; name: string; members: number; lead: string | null; pages: number; tags: number };

export type TeamPagePayload = {
  isAdmin: boolean;
  canPick: boolean;
  isFree: boolean;
  tab: TeamTab;
  sel: string | null;
  team: { id: string; name: string } | null;
  teams: { id: string; name: string }[];
  channels: TeamChannel[];
  tags: TeamTag[];
  members: TeamMember[];
  teamMembers: TeamMember[];
  teamCh: TeamChannel[];
  teamTags: TeamTag[];
  rail: TeamRail[];
  freeCount: number;
  stats: { views: number | null; sold: number | null };
  adminTeams: Team[];
  adminUsers: TeamAdminUser[];
};

const one = (sp: PageQuery, k: string) => sp[k] || null;
const shift = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10);

/** Page payload for `/team`. Mutations stay on Next. */
export async function localTeamPage(user: CurrentUser, sp: PageQuery): Promise<TeamPagePayload> {
  const isAdmin = user.role === "admin";
  const [{ data: chRaw }, { data: teamsRaw }, { data: memRaw }] = await Promise.all([
    (async () => {
      const q = (cols: string) => sb.social().from("channels").select(cols).eq("is_active", true).order("platform").order("name");
      const r = await q("id, name, platform, team_id, username, is_rnd");
      return r.error?.code === "42703" ? await q("id, name, platform, team_id, username") : r;
    })(),
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name"),
    (() => {
      const q = sb.core().from("profiles").select("id, full_name, role, team_id, is_team_lead").eq("is_active", true).order("full_name");
      return isAdmin ? q : user.team_id ? q.eq("team_id", user.team_id) : Promise.resolve({ data: [] as TeamMember[] });
    })(),
  ]);
  const adminTeams = isAdmin ? await getTeams() : [];
  const adminUsers: TeamAdminUser[] = isAdmin
    ? ((await sb.core().from("profiles").select("id, email, full_name, role, is_active, team_id, is_team_lead").order("full_name")).data ?? []).map((u) => ({
        id: u.id as string,
        email: u.email as string,
        full_name: u.full_name as string,
        role: normalizeRole(u.role),
        is_active: !!u.is_active,
        team_id: (u.team_id ?? null) as string | null,
        is_team_lead: !!u.is_team_lead,
      }))
    : [];
  const all = (chRaw ?? []) as unknown as TeamChannel[];
  const teams = (teamsRaw ?? []) as { id: string; name: string }[];
  const members = ((memRaw ?? []) as TeamMember[]).map((m) => ({ ...m, role: normalizeRole(m.role) }));
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const isTag = (c: TeamChannel) => c.id.startsWith(TT_NAME_PREFIX);
  const channels = all.filter((c) => !isTag(c));
  const tags: TeamTag[] = all.filter((c) => isTag(c) && c.team_id).map((c) => ({
    id: c.id, name: c.name, platform: c.platform, raw: c.username ?? null, teamId: c.team_id!, teamName: teamName.get(c.team_id!) ?? "—",
  }));
  const freeCount = channels.filter((c) => !c.team_id).length;
  const wanted = one(sp, "t");
  const sel = isAdmin
    ? (wanted === TEAM_FREE ? TEAM_FREE : teams.some((t) => t.id === wanted) ? wanted! : user.team_id && teamName.has(user.team_id) ? user.team_id : teams[0]?.id ?? null)
    : user.team_id;
  const isFree = sel === TEAM_FREE;
  const team = sel && !isFree ? { id: sel, name: teamName.get(sel) ?? "—" } : null;
  const canPick = isAdmin || (user.is_team_lead && !!user.team_id && user.team_id === team?.id);
  const tab: TeamTab = (["pages", "members", "tags", "connect"] as const).find((t) => t === one(sp, "tab") && (t !== "connect" || canPick)) ?? "pages";
  const teamMembers = team ? members.filter((m) => m.team_id === team.id) : [];
  const teamCh = team ? channels.filter((c) => c.team_id === team.id) : [];
  const teamTags = team ? tags.filter((t) => t.teamId === team.id) : [];
  const stats = team && (teamCh.length || teamTags.length)
    ? await (() => {
        const to = todayVN(), from = shift(to, -29);
        const chIds = teamCh.map((c) => c.id).sort();
        return teamStats(chIds, [...chIds, ...teamTags.map((t) => t.id)].sort(), from, to);
      })()
    : { views: null, sold: null };
  const rail = teams.map((t) => ({
    id: t.id,
    name: t.name,
    members: members.filter((m) => m.team_id === t.id).length,
    lead: members.find((m) => m.team_id === t.id && m.is_team_lead)?.full_name ?? null,
    pages: channels.filter((c) => c.team_id === t.id).length,
    tags: tags.filter((x) => x.teamId === t.id).length,
  }));
  return {
    isAdmin, canPick, isFree, tab, sel, team, teams, channels, tags, members, teamMembers, teamCh, teamTags,
    rail, freeCount, stats, adminTeams, adminUsers,
  };
}
