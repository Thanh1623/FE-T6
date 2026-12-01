import "server-only";
import { daysBetween, getAccounts, parseFilters, todayVN, type Filters } from "@/lib/data";
import { loadFreshness, type Freshness, type FreshKey } from "@/lib/data-freshness";
import { getTeams, type Team } from "@/lib/pipeline";
import { loadChannelMarkets, parseMarket, type Market } from "@/lib/channel-market";
import { loadSpuRules } from "@/lib/spu-rules";
import { loadSpuStatsHistory, type SpuStatPoint } from "@/lib/spu-stats-history";
import { querySpu, resolveOpenView, type SortKey, type SpuQuery, type SpuQueryResult } from "@/lib/spu-query";
import { GROUPS, STATUS_FILTERS, type SpuRules, type StatusFilter, type View } from "@/lib/spu-tracking";
import { loadRollingWinByMarket, type RollingWin } from "@/lib/spu-winflags";
import { VIEW_FILTERS, type DrawerMode, type ViewFilter } from "@/app/(dash)/spu/drawer-filters";
import type { CurrentUser } from "@/lib/session";

export const SPU_PAGE_SIZE = 50;
const SORT_KEYS: Record<SortKey, true> = {
  stock: true, available: true, incoming: true, age: true, sold: true, videos: true, teams: true, views: true, views3: true,
};

export type PageQuery = Record<string, string>;

export type SpuPagePayload = {
  filters: Filters;
  days: number;
  endAge: number;
  teamList: Team[];
  teamNames: string[];
  rules: SpuRules;
  fresh: Record<FreshKey, Freshness> & { videoMessage: string | null };
  history: SpuStatPoint[];
  group: string;
  q: string;
  status: StatusFilter;
  dv: ViewFilter;
  dt: string | null;
  spuOpen: string;
  mode: DrawerMode;
  sort: SortKey;
  dir: "asc" | "desc";
  market: Market;
  result: SpuQueryResult;
  openView: View | null;
  defaultTeam: string | null;
  winMeta: RollingWin["meta"];
};

const one = (sp: PageQuery, k: string) => sp[k] ?? "";
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

/** Page payload for `/spu`. GET-only — caller records stats. */
export async function localSpuPage(_user: CurrentUser, sp: PageQuery): Promise<SpuPagePayload> {
  const f = parseFilters(sp);
  const days = Math.max(1, daysBetween(f.from, f.to));
  const endAge = Math.max(0, daysBetween(f.to, todayVN()) - 1);
  const [teamList, rules, fresh, history] = await Promise.all([
    getTeams(true), loadSpuRules(), loadFreshness(), loadSpuStatsHistory(),
  ]);
  const teamNames = teamList.filter((t) => f.teams.includes(t.id)).map((t) => t.name);
  const group = (GROUPS as readonly string[]).includes(one(sp, "group")) ? one(sp, "group") : "";
  const q = one(sp, "q").trim();
  const status = (STATUS_FILTERS.some((s) => s.id === one(sp, "status")) ? one(sp, "status") : "all") as StatusFilter;
  const dv = (VIEW_FILTERS.some(([k]) => k === one(sp, "dv")) ? one(sp, "dv") : "all") as ViewFilter;
  const dt = one(sp, "dt") || null;
  const spuOpen = one(sp, "spu");
  const mode = (["views", "team"].includes(one(sp, "mode")) ? one(sp, "mode") : "new") as DrawerMode;
  const sort = (one(sp, "sort") in SORT_KEYS ? one(sp, "sort") : "stock") as SortKey;
  const dir = one(sp, "dir") === "asc" ? "asc" : "desc";
  const wantPage = Math.max(1, Math.floor(Number(one(sp, "page"))) || 1);
  const words = norm(q).split(/\s+/).filter(Boolean);
  const teamIds = f.teams.filter((id) => teamList.some((t) => t.id === id));
  const market = parseMarket(one(sp, "market"));
  const [accountsAll, markets] = await Promise.all([getAccounts(), loadChannelMarkets()]);
  const pageIds = teamIds.length
    ? accountsAll.filter((a) => a.team_id && teamIds.includes(a.team_id)).map((a) => a.id)
    : null;
  const winFlags = await loadRollingWinByMarket({
    pageIds, poolIds: accountsAll.map((a) => a.id), markets, market, channels: [], rules: rules.win,
  });
  const query0: SpuQuery = {
    today: todayVN(), days, endAge, teams: teamNames, wh: one(sp, "wh"), group, words, status, sort, dir,
    page: wantPage, pageSize: SPU_PAGE_SIZE, market, rules, win: winFlags,
  };
  const result = await querySpu(query0);
  const defaultTeam = teamNames.length === 1 ? teamNames[0] : null;
  const openView = spuOpen ? await resolveOpenView(spuOpen, query0, result) : null;
  return {
    filters: f, days, endAge, teamList, teamNames, rules, fresh, history, group, q, status, dv, dt,
    spuOpen, mode, sort, dir, market, result, openView, defaultTeam, winMeta: winFlags.meta,
  };
}
