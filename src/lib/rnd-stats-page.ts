import "server-only";
import { todayVN } from "@/lib/data";
import { pipelineStats } from "@/lib/pipeline";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

function monthRange(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return [`${m}-01`, `${m}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0")}`] as const;
}

/** Page payload for `/rnd/stats`. GET-only. */
export async function localRndStatsPage(_user: CurrentUser, sp: PageQuery) {
  const month = sp.month ?? "";
  const all = month === "all";
  const m = !all && /^\d{4}-\d{2}$/.test(month) ? month : todayVN().slice(0, 7);
  const [from, to] = all ? (["2020-01-01", todayVN()] as const) : monthRange(m);
  const stats = await pipelineStats(from, to);
  return { month: m, all, from, to, stats };
}
