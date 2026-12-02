import "server-only";
import { loadVideoWinRules } from "@/lib/spu-rules";
import { loadSpuAliases, oldCodesOf } from "@/lib/spu-alias";
import {
  getAccounts, getPostsPageCached, getProductInfo, limitByTeams, parseFilters, scopePageIds,
  type AccountInfo, type Filters, type PostRow, type PostSku, type ProductInfo,
} from "@/lib/data";
import { getTeams, type Team } from "@/lib/pipeline";
import { postTrends } from "@/lib/post-trends";
import type { CurrentUser } from "@/lib/session";
import { limitAccounts, type TeamScope } from "@/lib/team-scope";
import type { Trend } from "@/lib/trend";

export type PageQuery = Record<string, string>;
export const POSTS_PAGE_SIZE = 24;
export const POST_SORTS = {
  views: "Lượt xem",
  viewers: "Người xem",
  video_views: "Xem video",
  clicks: "Lượt nhấp",
  reactions: "Cảm xúc",
  comments: "Bình luận",
} as const;
export const POST_SKU_FILTERS = { all: "Tất cả", with: "Đã gắn mã SP", without: "Chưa gắn mã", unknown: "Mã chưa khai báo" } as const;

export type PostsPagePayload = {
  filters: Filters;
  sort: keyof typeof POST_SORTS;
  sku: PostSku;
  kind: "all" | "video";
  minv: string;
  spu: string | null;
  q: string;
  teams: Team[];
  accounts: AccountInfo[];
  posts: PostRow[];
  total: number;
  page: number;
  pages: number;
  products: Record<string, ProductInfo>;
  trends: Record<string, Trend>;
};

/** Page payload for `/posts`. */
export async function localPostsPage(_user: CurrentUser, sp: PageQuery): Promise<PostsPagePayload> {
  const scope: TeamScope = { limited: false, teamId: _user.team_id, teamName: null, channelIds: [] };
  const f = parseFilters(sp);
  const sort = (sp.sort && sp.sort in POST_SORTS ? sp.sort : "views") as keyof typeof POST_SORTS;
  const sku = (sp.sku && sp.sku in POST_SKU_FILTERS ? sp.sku : "all") as PostSku;
  const kind = sp.kind === "video" ? "video" : "all";
  const minv = (["1000", "5000", "10000", "win"].includes(sp.minv ?? "") ? sp.minv : "all") as string;
  const viewFilter = minv === "all" ? undefined : minv === "win" ? await loadVideoWinRules() : Number(minv);
  const spu = sp.spu && /^[A-Za-z]{1,4}\d{3,}$/.test(sp.spu) ? sp.spu.toUpperCase() : null;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const teams = await getTeams(true);
  const accounts = limitByTeams(limitAccounts((await getAccounts()).filter((a) => a.platform === "facebook" || a.platform === "tiktok"), scope), f);
  const picked = scopePageIds(f, accounts.map((a) => a.id));
  const shown = picked ? accounts.filter((a) => picked.includes(a.id)) : accounts;
  const wantPage = Math.max(1, Math.floor(Number(sp.page || 1)) || 1);
  const ids = shown.map((a) => a.id);
  const spuCodes = spu ? [spu, ...oldCodesOf(await loadSpuAliases(), spu)] : undefined;
  let res = ids.length
    ? await getPostsPageCached(ids, f.from, f.to, sort, wantPage, POSTS_PAGE_SIZE, sku, kind, spuCodes, viewFilter, q)
    : { posts: [] as PostRow[], total: 0 };
  const pages = Math.max(1, Math.ceil(res.total / POSTS_PAGE_SIZE));
  const page = Math.min(wantPage, pages);
  if (page !== wantPage && ids.length) {
    res = await getPostsPageCached(ids, f.from, f.to, sort, page, POSTS_PAGE_SIZE, sku, kind, spuCodes, viewFilter, q);
  }
  const { posts, total } = res;
  const [products, trendMap] = await Promise.all([
    getProductInfo(posts.flatMap((p) => p.product_codes)),
    postTrends(posts.map((p) => p.id)),
  ]);
  const trends: Record<string, Trend> = {};
  for (const [id, t] of trendMap) trends[id] = t;
  return { filters: f, sort, sku, kind, minv, spu, q, teams, accounts, posts, total, page, pages, products, trends };
}
