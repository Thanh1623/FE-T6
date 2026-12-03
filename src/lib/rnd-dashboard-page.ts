import "server-only";
import { loadFlowEvals } from "@/app/(dash)/rnd/dashboard/flow-evals";
import { loadChannelMarkets, parseMarket } from "@/lib/channel-market";
import { daysBetween, getAccounts, limitByTeams, parseFilters, todayVN } from "@/lib/data";
import { rndTrafficCached } from "@/lib/rnd-channel-traffic";
import { rndDashboardCached, testCostReportCached } from "@/lib/rnd-dash-cache";
import { winNotices } from "@/lib/rnd-dashboard";
import { getTeams } from "@/lib/pipeline";
import { loadSpuRules, loadVideoWinRules } from "@/lib/spu-rules";
import { loadDashSpu } from "@/lib/spu-dash";
import { loadVideoDetails, type VideoDetail } from "@/lib/spu-data";
import { loadFirstDays } from "@/lib/video-win-data";
import type { First3d } from "@/lib/video-win";
import { loadLaunchWinFlagsByMarket, loadRollingWinByMarket } from "@/lib/spu-winflags";
import { spuWinStats } from "@/lib/spu-win";
import { canSeeProfit, isRndEditor, type CurrentUser } from "@/lib/session";
import { limitAccounts, scopedPageIds, type TeamScope } from "@/lib/team-scope";

export type PageQuery = Record<string, string>;

function wireJson(value: unknown): unknown {
  if (value instanceof Set) return [...value].sort();
  if (value instanceof Map) return Object.fromEntries([...value].map(([k, v]) => [k, wireJson(v)]));
  if (Array.isArray(value)) return value.map(wireJson);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, wireJson(v)]));
  }
  return value;
}

const one = (sp: PageQuery, k: string) => sp[k] || undefined;

export type SpuAlertEnrich = {
  vidDetail: Record<string, VideoDetail>;
  first3d: Record<string, First3d>;
};

/** SpuAlerts enrichment — chạy trên Nest (thin); Next không gọi service-role khi USE_NEST_ALL=1. */
async function loadSpuAlertEnrich(dash: Awaited<ReturnType<typeof loadDashSpu>> | null): Promise<SpuAlertEnrich | null> {
  if (!dash?.vids?.items?.length) return null;
  const ids = dash.vids.items.slice(0, 10).map(({ x }) => x.id);
  const [vidDetail, first3d] = await Promise.all([loadVideoDetails(ids), loadFirstDays(ids, 3)]);
  return { vidDetail: Object.fromEntries(vidDetail), first3d: Object.fromEntries(first3d) };
}

/** Page payload for `/rnd/dashboard`. Test-view still loads TestResults on Next. */
export async function localRndDashboardPage(user: CurrentUser, sp: PageQuery) {
  const isMedia = user.role === "media";
  const view = one(sp, "view") === "test" ? "test" : one(sp, "view") === "rnd" && !isMedia ? "rnd" : "overview";
  const team = one(sp, "team") ?? null;
  if (view === "test") {
    return {
      view: "test" as const,
      isMedia,
      userName: user.full_name,
      notices: isMedia ? null : await winNotices(team),
    };
  }
  const f = parseFilters(sp);
  const market = parseMarket(one(sp, "market"));
  const canSeeCost = isRndEditor(user) || canSeeProfit(user) || user.is_team_lead;
  const pSpu = loadSpuRules();
  const isRndView = view === "rnd";
  const pDash = isRndView ? rndDashboardCached(user, { from: f.from, to: f.to, teams: f.teams, market }) : Promise.resolve(null);
  const pCost = isRndView && canSeeCost ? testCostReportCached({ from: f.from, to: f.to, teams: f.teams, market }) : Promise.resolve(null);
  const pVideoWin = loadVideoWinRules();
  const pFlow = isRndView ? loadFlowEvals(f) : Promise.resolve(null);
  const pTraffic = isRndView ? rndTrafficCached(f.from, f.to, market).catch(() => null) : Promise.resolve(null);
  const scope: TeamScope = { limited: false, teamId: user.team_id, teamName: null, channelIds: [] };
  const [teams, rawAccounts] = await Promise.all([getTeams(true), getAccounts()]);
  const accounts = limitByTeams(limitAccounts(rawAccounts.filter((a) => a.platform === "facebook" || a.platform === "instagram" || a.platform === "tiktok"), scope), f);
  const pageIdsBase = scopedPageIds(f, accounts, scope);
  const markets = await loadChannelMarkets();
  const poolIds = rawAccounts.map((a) => a.id);
  const pageIds = market === "all" ? pageIdsBase : (pageIdsBase ?? poolIds).filter((id) => (markets[id] ?? "vn") === market);
  const spuRules = await pSpu;
  const periodDays = Math.max(1, daysBetween(f.from, f.to)), periodEnd = Math.max(0, daysBetween(f.to, todayVN()) - 1);
  const teamNames = teams.filter((t) => f.teams.includes(t.id)).map((t) => t.name);
  const videoWinRule = await pVideoWin;
  const rndWinP = isRndView ? (codes: string[]) => loadLaunchWinFlagsByMarket({ codes, from: new Date(Date.parse(todayVN()) - 400 * 86_400_000).toISOString().slice(0, 10), to: todayVN(), pageIds: pageIdsBase, poolIds, markets, market, channels: f.channels, rules: spuRules.win }) : null;
  const dashP = isRndView ? null : loadRollingWinByMarket({ pageIds: pageIdsBase, poolIds, markets, market, channels: f.channels, rules: spuRules.win })
    .then((winFlags) => loadDashSpu({ today: todayVN(), days: periodDays, endAge: periodEnd, teams: teamNames, pageIds, rules: spuRules, limit: 8, win: winFlags }));
  const [dashN, dN, win, costReport] = await Promise.all([
    dashP,
    pDash,
    spuWinStats({ from: f.from, to: f.to, teams: f.teams, pageIds, channels: f.channels, winRules: spuRules.win, videoWin: videoWinRule, winFlags: rndWinP ?? undefined, stockInfo: dashP ? dashP.then((x) => ({ stockStatus: x.stockStatus, s1Codes: x.s1Codes })) : undefined }),
    pCost,
  ]);
  const [videoWin, flowN, rndTraffic] = await Promise.all([pVideoWin, pFlow, pTraffic]);
  const monthly = daysBetween(f.from, f.to) >= 28 && daysBetween(f.from, f.to) <= 31;
  const spuAlertEnrich = !isRndView && dashN ? await loadSpuAlertEnrich(dashN) : null;
  return {
    view: view as "rnd" | "overview",
    isMedia,
    userName: user.full_name,
    notices: null,
    filters: f,
    market,
    teams,
    accounts,
    dash: dashN ? wireJson(dashN) as typeof dashN : dashN,
    d: dN,
    win,
    costReport,
    flow: flowN,
    rndTraffic,
    videoWin,
    spuRules,
    monthly,
    canSeeCost,
    spuAlertEnrich,
  };
}
