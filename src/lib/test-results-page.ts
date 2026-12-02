import "server-only";
import { listEvaluations, type Evaluation } from "@/lib/eval/data";
import { getAccounts, type AccountInfo } from "@/lib/data";
import { getTeams, type Team } from "@/lib/pipeline";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type PageQuery = Record<string, string>;

export type TestResultsPagePayload = {
  allEvals: Evaluation[];
  accounts: AccountInfo[];
  teams: Team[];
  people: { id: string; team_id: string | null }[];
};

/** DB fetch for dashboard "Báo cáo test mẫu". Computation stays in the RSC. */
export async function localTestResultsPage(_user: CurrentUser, _sp: PageQuery): Promise<TestResultsPagePayload> {
  const [allEvals, accounts, teams, { data: people }] = await Promise.all([
    listEvaluations({ testOnly: true }),
    getAccounts(),
    getTeams(true),
    sb.core().from("profiles").select("id, team_id"),
  ]);
  return {
    allEvals,
    accounts,
    teams,
    people: (people ?? []).map((p) => ({ id: p.id as string, team_id: (p.team_id as string | null) ?? null })),
  };
}
