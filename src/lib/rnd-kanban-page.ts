import "server-only";
import { getEvaluationsByProduct } from "@/lib/eval/data";
import { channelCoverage, getTeams, listPipeline } from "@/lib/pipeline";
import { getCardStats, listRndProducts as listCodes, signImages } from "@/lib/rnd";
import { latestSessions, listGoals } from "@/lib/kpi";
import { getProductInfo } from "@/lib/data";
import { isRndEditor, type CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page payload for `/rnd/kanban`. Grid writes stay on Next. */
export async function localRndKanbanPage(user: CurrentUser, sp: PageQuery) {
  const v = sp.view;
  const view = v === "codes" || v === "killed" ? v : "board";
  const team = sp.team || null;
  const mine = sp.mine === "1";
  const editor = isRndEditor(user);
  const status = sp.status || undefined;

  if (view === "codes") {
    const products = await listCodes(status);
    const [stats, images, catalog, sessions, goals] = await Promise.all([
      getCardStats(products),
      signImages(products.map((p) => p.image_paths[0]).filter(Boolean)),
      getProductInfo(products.map((p) => p.sapo_code ?? p.code)),
      latestSessions(products.map((p) => p.id)),
      listGoals(true),
    ]);
    const evals = await getEvaluationsByProduct(products.map((p) => p.id));
    return { view: "codes" as const, editor, status: status ?? null, products, stats, images, catalog, sessions, goals, evals };
  }

  const [items, teams] = await Promise.all([listPipeline({ team, mine: mine ? user.id : null, killed: view === "killed" }), getTeams()]);
  const p4Codes = items.filter((i) => i.stage === "p4" && i.code).map((i) => i.code!);
  const [images, evals, cover] = await Promise.all([
    signImages(items.map((i) => i.image_paths[0]).filter(Boolean)),
    getEvaluationsByProduct(items.filter((i) => i.stage === "p4" || i.stage === "p5").map((i) => i.id)),
    channelCoverage(p4Codes),
  ]);
  return {
    view: view as "board" | "killed",
    team,
    mine,
    editor,
    items,
    teams,
    images,
    evals,
    cover: {
      channels: cover.channels,
      posted: Object.fromEntries([...cover.posted].map(([k, s]) => [k, [...s]])),
    },
  };
}
