import "server-only";
import { loadCodeLinks, lifecycleOf } from "@/lib/code-links";
import { evaluateCommercial } from "@/lib/commercial-eval";
import { getAccounts, getProductInfo } from "@/lib/data";
import { getEvaluation } from "@/lib/eval/data";
import { latestHandoff } from "@/lib/handoff";
import { listGoals, listSessions, listTemplates } from "@/lib/kpi";
import { getPipelineDetail, getRndOptions, getTeams, type PipelineItem } from "@/lib/pipeline";
import { stageIndex } from "@/lib/pipeline-constants";
import { loadProductMessages } from "@/lib/product-chat";
import { getCardStats, getFieldSuggestions, getProductVideos, getRndHistory, getRndProduct, signImages } from "@/lib/rnd";
import { canApprove, canSeeProfit, isRndEditor, profileNames, type CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";
import { isTestCode } from "@/lib/tags";

export type PageQuery = Record<string, string>;

function namesRecord(m: Map<string, string>) {
  return Object.fromEntries(m);
}

/** Page payload for `/rnd/[id]`. Mutations stay on Next. */
export async function localRndDetailPage(user: CurrentUser, sp: PageQuery) {
  const id = sp.id ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { notFound: true as const };
  const product = await getRndProduct(id);
  if (!product) return { notFound: true as const };
  const pi = product as unknown as PipelineItem;
  const inPipeline = !!pi.stage;
  const tabParam = sp.tab || "";

  const [history, signed, suggestions, stats, catalog, sessions, goals, templates, accounts, videos] = await Promise.all([
    getRndHistory(id), signImages(product.image_paths), getFieldSuggestions(),
    getCardStats([pi]), getProductInfo(product.code ? [product.sapo_code ?? product.code] : []),
    listSessions(id), listGoals(), listTemplates(), getAccounts(), !tabParam || tabParam === "overview" ? getProductVideos(pi) : Promise.resolve([]),
  ]);
  const [evaluation, handoff, { data: dec }] = await Promise.all([
    product.code ? getEvaluation(product.code) : null, latestHandoff(id),
    sb.rnd().from("current_decisions").select("result, suggested, note, decided_at, decided_by").eq("product_id", id).maybeSingle(),
  ]);
  const d = dec as { result: "win" | "win_traffic" | "win_sp" | "fail"; suggested: string | null; note: string | null; decided_at: string; decided_by: string | null } | null;
  const { data: archived } = await sb.rnd().from("products").select("id, archived_code, created_at").eq("merged_into", id);
  const { data: oldDecs } = archived?.length
    ? await sb.rnd().from("decisions").select("id, result, note, decided_at, decided_by").in("product_id", archived.map((a) => a.id)).order("decided_at", { ascending: false })
    : { data: [] };
  const myLinks = product.code && isTestCode(product.code) ? (await loadCodeLinks()).filter((l) => l.product_id === id) : null;
  const lifecycles = myLinks ? await Promise.all(myLinks.map(lifecycleOf)) : [];
  const editor = isRndEditor(user);
  const viewer = user.role === "media";
  const approver = canApprove(user, pi.team_id ?? null);
  const chatP = loadProductMessages(id).catch(() => null);
  const pipe = inPipeline ? await getPipelineDetail(id) : null;
  const [teams, options, designSigned] = inPipeline ? await Promise.all([
    getTeams(true), getRndOptions(), signImages(pipe!.design?.image_paths ?? []),
  ]) : [[], null, {} as Record<string, string>];
  const names = await profileNames([
    d?.decided_by, ...(oldDecs ?? []).map((x) => x.decided_by), pi.approved_by, pi.created_by, pipe?.design?.assignee_id, ...(pipe?.media ?? []).map((m) => m.assignee_id),
    ...(pipe?.samples ?? []).map((s) => s.created_by),
  ]);
  const commercial = inPipeline && !viewer && (editor || canSeeProfit(user) || approver) && stageIndex(pi.stage) >= stageIndex("p4") ? await evaluateCommercial(id) : null;
  const chat = await chatP;
  const pickList = options ?? await getRndOptions();
  return {
    notFound: false as const,
    id,
    created: sp.created ?? "",
    tabParam,
    product,
    history,
    signed,
    suggestions,
    stats,
    catalog,
    sessions,
    goals,
    templates,
    accounts,
    videos,
    evaluation,
    handoff,
    decision: d,
    archived: archived ?? [],
    oldDecs: oldDecs ?? [],
    myLinks,
    lifecycles,
    pipe,
    teams,
    options,
    designSigned,
    names: namesRecord(names),
    commercial,
    chat,
    pickList,
    editor,
    viewer,
    approver,
    inPipeline,
  };
}
