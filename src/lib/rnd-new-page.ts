import "server-only";
import { getTeams } from "@/lib/pipeline";
import { getFieldSuggestions } from "@/lib/rnd";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page payload for `/rnd/new`. Create stays on Next. */
export async function localRndNewPage(user: CurrentUser, sp: PageQuery) {
  const code = sp.code ?? "";
  const [suggestions, teams] = await Promise.all([getFieldSuggestions(), getTeams(true)]);
  return { code, declare: !!code, suggestions, teams, teamId: user.team_id };
}
