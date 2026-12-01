import "server-only";
import { getPostsPage, parseFilters, scopePageIds } from "@/lib/data";
import { PLATFORMS } from "@/lib/platforms";
import { cardProducts, codeInfos, filterCodes, getRndChannels, RESULT_FILTERS, type ResultFilter } from "@/lib/rnd-video";
import { postTrends } from "@/lib/post-trends";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

const SORTS = { views: true, published_at: true, reactions: true, video_views: true, comments: true } as const;
const CARD_SIZES = { s: true, m: true, l: true } as const;
const PAGE_SIZE = 30;

/** Page payload for `/rnd-library`. Link mutations stay on Next. */
export async function localRndLibraryPage(user: CurrentUser, sp: PageQuery) {
  const f = parseFilters(sp);
  const sort = (sp.sort in SORTS ? sp.sort : "views") as keyof typeof SORTS;
  const result = (sp.result in RESULT_FILTERS ? sp.result : "all") as ResultFilter;
  const onlySource = sp.source === "1";
  const size = (sp.size in CARD_SIZES ? sp.size : "m") as keyof typeof CARD_SIZES;
  const allChannels = await getRndChannels();
  if (allChannels === null || !allChannels.length) {
    return {
      empty: true as const,
      noMigration: allChannels === null,
      isAdmin: user.role === "admin",
      canLink: user.role === "admin" || user.role === "rnd",
    };
  }
  const platformsHere = Object.keys(PLATFORMS).filter((k) => allChannels.some((c) => c.platform === k));
  const platform = platformsHere.includes(sp.platform) ? sp.platform : "all";
  const channels = platform === "all" ? allChannels : allChannels.filter((c) => c.platform === platform);
  const picked = scopePageIds(f, channels.map((a) => a.id));
  const ids = picked ? channels.filter((a) => picked.includes(a.id)).map((a) => a.id) : channels.map((a) => a.id);
  const infos = await codeInfos();
  const codes = filterCodes(infos, result, onlySource);
  const wantPage = Math.max(1, Math.floor(Number(sp.page)) || 1);
  let res = ids.length ? await getPostsPage(ids, f.from, f.to, sort, wantPage, PAGE_SIZE, "all", "video", codes ?? undefined) : { posts: [] as Awaited<ReturnType<typeof getPostsPage>>["posts"], total: 0 };
  const pages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
  const page = Math.min(wantPage, pages);
  if (page !== wantPage && ids.length) res = await getPostsPage(ids, f.from, f.to, sort, page, PAGE_SIZE, "all", "video", codes ?? undefined);
  const { posts, total } = res;
  const [cards, trends] = await Promise.all([cardProducts(posts, infos), postTrends(posts.map((p) => p.id))]);
  return {
    empty: false as const,
    noMigration: false,
    isAdmin: user.role === "admin",
    canLink: user.role === "admin" || user.role === "rnd",
    filters: f,
    sort,
    result,
    onlySource,
    size,
    allChannels,
    platformsHere,
    platform,
    channels,
    posts,
    total,
    page,
    pages,
    cards: Object.fromEntries(cards),
    trends: Object.fromEntries(trends),
  };
}
