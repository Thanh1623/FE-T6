import "server-only";
import { loadFreshness, type Freshness, type FreshKey } from "@/lib/data-freshness";
import { COMMERCIAL_RULES_KEY, mergeCommercialRules } from "@/lib/commercial-eval";
import type { CommercialRules } from "@/lib/commercial-math";
import { SPU_RULES_KEY, mergeSpuRules } from "@/lib/spu-rules";
import { listTemplates, type Template } from "@/lib/kpi";
import { getTeams } from "@/lib/pipeline";
import { sb } from "@/lib/supabase/admin";
import type { CurrentUser } from "@/lib/session";
import type { SpuRules } from "@/lib/spu-tracking";

export type PageQuery = Record<string, string>;

export const KPI_TABS = [
  { id: "data", label: "Dữ liệu", desc: "Nhập file, đồng bộ API, độ mới" },
  { id: "win", label: "Quy tắc Win", desc: "Điều kiện chấm Win mã test và SPU" },
  { id: "classify", label: "Phân loại & đánh giá", desc: "Bán chạy / chậm, thương mại hoá" },
  { id: "log", label: "Nhật ký", desc: "Lịch sử cập nhật dữ liệu (chỉ Quản lý)" },
] as const;
export type KpiTab = (typeof KPI_TABS)[number]["id"];

export const KPI_LOG_SIZE = 50;

export type KpiLogRow = {
  id: number; at: string; kind: string; ok: boolean; summary: string;
  detail: Record<string, unknown> | null; actor_name: string | null; source: string;
};

export type KpiLogPayload = {
  error: string | null;
  rows: KpiLogRow[];
  count: number;
  page: number;
  pages: number;
  kind: string;
};

export type KpiYoutubeRow = {
  id: string; name: string; followers: number | null; lastSyncedAt: string | null; teamName: string | null;
};

export type KpiPagePayload = {
  isAdmin: boolean;
  tab: KpiTab;
  templates: Template[];
  windowDays: number;
  evalCounts: Record<string, number>;
  spuRules: SpuRules;
  spuCustom: boolean;
  winCustom: boolean;
  commercialRules: CommercialRules;
  commercialCustom: boolean;
  fresh: Record<FreshKey, Freshness> & { videoMessage: string | null };
  noImage: number;
  images: { count: number | null; updatedAt: string | null };
  splits: { code: string; newCode: string; skus: number }[];
  receipts: { count: number | null; from: string | null; to: string | null };
  youtube: KpiYoutubeRow[];
  log: KpiLogPayload | null;
};

const one = (sp: PageQuery, k: string) => sp[k] ?? "";

async function countInStockNoImage(): Promise<number> {
  try {
    const [{ data: stock }, { data: imgs }, { data: cat }] = await Promise.all([
      sb.sales().from("inventory_stock").select("code").gt("stock", 0),
      sb.sales().from("spu_images").select("code").not("image_url", "is", null),
      sb.sales().from("catalog").select("code").not("image_url", "is", null),
    ]);
    const hasImg = new Set([
      ...(imgs ?? []).map((r) => String(r.code).toUpperCase().split("-")[0]),
      ...(cat ?? []).map((r) => String(r.code).toUpperCase().split("-")[0]),
    ]);
    const inStock = new Set((stock ?? []).map((r) => String(r.code).toUpperCase().split("-")[0]));
    let count = 0;
    for (const c of inStock) if (!hasImg.has(c)) count++;
    return count;
  } catch {
    return 0;
  }
}

export async function loadKpiLog(kind: string, page: number): Promise<KpiLogPayload> {
  let q = sb.core().from("system_logs")
    .select("id, at, kind, ok, summary, detail, actor_name, source", { count: "exact" })
    .order("at", { ascending: false })
    .range((page - 1) * KPI_LOG_SIZE, page * KPI_LOG_SIZE - 1);
  if (kind) q = q.eq("kind", kind);
  const { data, count, error } = await q;
  if (error) {
    return { error: error.message, rows: [], count: 0, page, pages: 1, kind };
  }
  return {
    error: null,
    rows: (data ?? []) as KpiLogRow[],
    count: count ?? 0,
    page,
    pages: Math.max(1, Math.ceil((count ?? 0) / KPI_LOG_SIZE)),
    kind,
  };
}

/** Page payload for `/kpi`. Mutations stay on Next. */
export async function localKpiPage(user: CurrentUser, sp: PageQuery): Promise<KpiPagePayload> {
  const isAdmin = user.role === "admin";
  const tabs = KPI_TABS.filter((x) => x.id !== "log" || isAdmin);
  const tab: KpiTab = tabs.some((x) => x.id === one(sp, "tab")) ? (one(sp, "tab") as KpiTab) : "data";
  const logPage = Math.max(1, Math.floor(Number(one(sp, "page"))) || 1);
  const logKind = one(sp, "kind");
  const [templates, { data: setting }, { data: evals }, { data: spuSetting }, { data: comSetting }, imgStat, { data: splitRows }, fresh, recFirst, recLast, noImage] = await Promise.all([
    listTemplates(isAdmin),
    sb.core().from("settings").select("value").eq("key", "evaluation").maybeSingle(),
    sb.rnd().from("evaluations").select("result"),
    sb.core().from("settings").select("value").eq("key", SPU_RULES_KEY).maybeSingle(),
    sb.core().from("settings").select("value").eq("key", COMMERCIAL_RULES_KEY).maybeSingle(),
    sb.sales().from("spu_images").select("updated_at", { count: "exact" }).order("updated_at", { ascending: false }).limit(1),
    sb.sales().from("sku_spu_overrides").select("sku, spu_code"),
    loadFreshness(),
    sb.sales().from("stock_receipts").select("received_on", { count: "exact" }).order("received_on", { ascending: true }).limit(1),
    sb.sales().from("stock_receipts").select("received_on").order("received_on", { ascending: false }).limit(1),
    countInStockNoImage(),
  ]);
  const youtube: KpiYoutubeRow[] = tab === "data" ? await (async () => {
    const [{ data: yt }, teams] = await Promise.all([
      sb.social().from("channels").select("id, name, followers_count, last_synced_at, team_id").eq("platform", "youtube").eq("is_active", true).order("name"),
      getTeams(true),
    ]);
    const teamName = new Map(teams.map((t) => [t.id, t.name]));
    return (yt ?? []).map((c) => ({
      id: String(c.id),
      name: String(c.name),
      followers: c.followers_count === null ? null : Number(c.followers_count),
      lastSyncedAt: (c.last_synced_at as string | null) ?? null,
      teamName: c.team_id ? teamName.get(c.team_id as string) ?? null : null,
    }));
  })() : [];
  const splitMap = new Map<string, number>();
  for (const r of splitRows ?? []) splitMap.set(String(r.spu_code), (splitMap.get(String(r.spu_code)) ?? 0) + 1);
  const splits = [...splitMap].sort(([a], [b]) => a.localeCompare(b)).map(([newCode, skus]) => ({
    code: newCode.slice(0, -1), newCode, skus,
  }));
  const evalCounts: Record<string, number> = {};
  for (const e of evals ?? []) evalCounts[e.result as string] = (evalCounts[e.result as string] ?? 0) + 1;
  const log = tab === "log" && isAdmin ? await loadKpiLog(logKind, logPage) : null;
  return {
    isAdmin,
    tab,
    templates,
    windowDays: Number((setting?.value as { window_days?: number } | null)?.window_days ?? 14),
    evalCounts,
    spuRules: mergeSpuRules(spuSetting?.value),
    spuCustom: !!spuSetting?.value,
    winCustom: !!(spuSetting?.value as { win?: unknown } | null)?.win,
    commercialRules: mergeCommercialRules(comSetting?.value),
    commercialCustom: !!comSetting?.value,
    fresh,
    noImage,
    images: {
      count: imgStat.error ? null : imgStat.count ?? 0,
      updatedAt: (imgStat.data?.[0]?.updated_at as string | undefined) ?? null,
    },
    splits,
    receipts: {
      count: recFirst.error ? null : recFirst.count ?? 0,
      from: (recFirst.data?.[0]?.received_on as string | undefined) ?? null,
      to: (recLast.data?.[0]?.received_on as string | undefined) ?? null,
    },
    youtube,
    log,
  };
}
