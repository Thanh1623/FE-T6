import "server-only";
import { parseFilters } from "@/lib/data";
import { STAGES, type Stage } from "@/lib/pipeline-constants";
import { rndDashboardCached } from "@/lib/rnd-dash-cache";
import { signThumbs } from "@/lib/rnd";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page payload for `/rnd/milestone`. Same dash cache as `/rnd/dashboard`. */
export async function localRndMilestonePage(user: CurrentUser, sp: PageQuery) {
  const f = parseFilters(sp);
  const stage = ((STAGES as readonly string[]).includes(sp.stage) ? sp.stage : "p0") as Stage;
  const here = sp.here === "1";
  const asList = sp.view === "list";
  const d = await rndDashboardCached(user, { from: f.from, to: f.to, teams: f.teams });
  const list = d.stageLists[stage][here ? "here" : "reached"];
  const thumbs = await signThumbs(list.map((p) => p.image).filter((x): x is string => !!x));
  const stageCounts = Object.fromEntries(
    STAGES.map((s) => [s, d.stageLists[s][here ? "here" : "reached"].length]),
  ) as Record<Stage, number>;
  return { filters: f, stage, here, asList, list, thumbs, stageCounts, userName: user.full_name };
}
