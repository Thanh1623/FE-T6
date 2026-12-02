import "server-only";
import { getHandoffOverview } from "@/lib/handoff-overview";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page payload for `/sample-push/overview`. Admin-only GET. */
export async function localSamplePushOverviewPage(_user: CurrentUser, sp: PageQuery) {
  const ch = sp.ch ?? "";
  const channelFilter: "all" | "posted" | "none" = ch === "posted" || ch === "none" ? ch : "all";
  const data = await getHandoffOverview();
  return {
    data,
    product: sp.product || null,
    channelFilter,
    q: sp.q ?? "",
    teamSort: sp.ts || null,
    channelSort: sp.cs || null,
  };
}
