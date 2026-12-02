import "server-only";
import { loadApiStale } from "@/lib/api-stale";
import { getAccounts, getLatestSyncLogs, type AccountInfo, type SyncLog } from "@/lib/data";
import { tokenStatuses, type TokenStatus } from "@/lib/meta/token";
import { getTeams, type Team } from "@/lib/pipeline";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";
import { localTasks } from "@/lib/tasks-data";
import type { ApiStale } from "@/lib/sync/api-videos";

export type ShellToken = Omit<TokenStatus, "expiresAt"> & { expiresAt: string | null };

export type ShellPagePayload = {
  logs: SyncLog[];
  accounts: AccountInfo[];
  tokens: ShellToken[];
  teams: Team[];
  apiStale: ApiStale | null;
  badges: { tasks: number; saobien: number };
};

/** Chrome data for dash layout (sync logs, tokens, badges). */
export async function localShellPage(user: CurrentUser): Promise<ShellPagePayload> {
  const [logs, accounts, tokens, allTeams, apiStale, tasks] = await Promise.all([
    getLatestSyncLogs(),
    getAccounts(),
    tokenStatuses(),
    getTeams(),
    loadApiStale().catch(() => null),
    localTasks(user).then((d) => d.total).catch(() => 0),
  ]);
  const base = () => sb.rnd().from("handoffs").select("*", { count: "exact", head: true }).eq("status", "pending");
  const hand = user.role === "admin" || !user.team_id
    ? await base()
    : await (async () => {
      const r = await base().eq("team_id", user.team_id);
      return r.error ? base() : r;
    })();
  return {
    logs,
    accounts,
    tokens: tokens.map((t) => ({ ...t, expiresAt: t.expiresAt ? t.expiresAt.toISOString() : null })),
    teams: allTeams,
    apiStale,
    badges: { tasks, saobien: hand.count ?? 0 },
  };
}
