import "server-only";
import { daysBetween, parseFilters, todayVN } from "@/lib/data";
import { getTeams } from "@/lib/pipeline";
import { loadSpuRules } from "@/lib/spu-rules";
import { canSeeProfit, type CurrentUser } from "@/lib/session";
import {
  MigrationMissing, loadCompanyClass, loadCost, loadRevMix, loadCurrent, loadExtra, loadMedia, loadMix,
  loadOrderList, loadOrderStaff, loadOrders, loadPo, loadSpu, loadSpuList, loadTeamOrders, loadTest, loadTop, previousRange,
  type OrderLine,
} from "@/lib/team-report";
import { loadPush, loadPushRequests } from "@/lib/team-push";
import { canonOf, loadSpuAliases } from "@/lib/spu-alias";
import { loadTeamWin } from "@/lib/team-win";

export type PageQuery = Record<string, string>;

export type QlhnSpuOrders = {
  sold: [string, number][];
  done: [string, number][];
  moved: [string, number][];
  short: [string, number][];
};

async function buildSpuOrdByCode(lines: OrderLine[]): Promise<Record<string, QlhnSpuOrders>> {
  const canonSpu = canonOf(await loadSpuAliases());
  const ordMap = new Map<
    string,
    { sold: Map<string, number>; done: Map<string, number>; moved: Map<string, number>; short: Map<string, number> }
  >();
  for (const l of lines) {
    const k = canonSpu(l[2]),
      g =
        ordMap.get(k) ??
        ordMap
          .set(k, { sold: new Map(), done: new Map(), moved: new Map(), short: new Map() })
          .get(k)!;
    const part = l[6] === "d" ? g.done : "plgwr".includes(l[6]) ? g.moved : g.short;
    for (const m of [g.sold, part]) m.set(l[1], (m.get(l[1]) ?? 0) + l[5]);
  }
  const arr = (m?: Map<string, number>) => [...(m ?? [])] as [string, number][];
  const out: Record<string, QlhnSpuOrders> = {};
  for (const [code, g] of ordMap) {
    out[code] = { sold: arr(g.sold), done: arr(g.done), moved: arr(g.moved), short: arr(g.short) };
  }
  return out;
}

const one = (sp: PageQuery, k: string) => sp[k] ?? "";

export type QlhnPagePayload = Awaited<ReturnType<typeof localQlhnPage>>;

function isStmtTimeout(e: unknown): boolean {
  const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
  return /57014|statement timeout|canceling statement/i.test(m);
}

async function resolveTeam(user: CurrentUser, sp: PageQuery) {
  const isAdmin = user.role === "admin";
  const f = parseFilters(typeof sp.range === "string" && sp.range ? sp : { ...sp, range: "this_month" });
  const teams = (await getTeams(true)).filter((t) => isAdmin || t.id === user.team_id);
  const team = teams.find((t) => t.id === f.teams[0]) ?? teams.find((t) => t.name === "Hồng Ngọc") ?? teams[0];
  return { isAdmin, f, teams, team };
}

/** DS đơn hàng (`tr_order_list`) — tách khỏi payload dashboard vì hay vượt statement_timeout 8s. */
export async function localQlhnLines(user: CurrentUser, sp: PageQuery): Promise<OrderLine[]> {
  const { team, f } = await resolveTeam(user, sp);
  if (!team) return [];
  return loadOrderList(team.name, f.from, f.to);
}

export type QlhnLinesView = { rows: OrderLine[]; staff: Record<string, string>; exportName: string };

/** DS đơn + tên sale (raw QLHN tab chi tiết). */
export async function localQlhnLinesView(user: CurrentUser, sp: PageQuery): Promise<QlhnLinesView> {
  const { team, f } = await resolveTeam(user, sp);
  if (!team) return { rows: [], staff: {}, exportName: "DS-don-hang" };
  const rows = await loadOrderList(team.name, f.from, f.to);
  const staff = await loadOrderStaff(team.name, f.from, f.to, rows.map((l) => l[1])).catch(() => ({} as Record<string, string>));
  return { rows, staff, exportName: `DS-don-hang_${team.name}_${f.from}_${f.to}` };
}

/** Page payload for `/qlhn`. Push mutations stay on Next. Cost only for admin. */
export async function localQlhnPage(user: CurrentUser, sp: PageQuery) {
  try {
    return await localQlhnPageOnce(user, sp);
  } catch (e) {
    // ponytail: remaining tr_* share one statement_timeout; one retry then surface
    if (!isStmtTimeout(e)) throw e;
    return localQlhnPageOnce(user, sp);
  }
}

async function localQlhnPageOnce(user: CurrentUser, sp: PageQuery) {
  const { isAdmin, f, teams, team } = await resolveTeam(user, sp);
  if (!team) return { empty: true as const };

  const showCost = canSeeProfit(user), excl = one(sp, "loai") === "1";
  const days = daysBetween(f.from, f.to);
  const prev = previousRange(f.from, f.to);
  const pm = prev;
  const qldhP = Promise.all([loadTeamOrders(team.name), loadPo()]).then(([orders, po]) => ({ orders, cov: po.cov, lines: po.lines })).catch(() => null);
  try {
    const rulesP = loadSpuRules();
    const mediaP = loadMedia(team.name, f.from, f.to);
    // Win/push không phụ thuộc DS đơn — chạy song song với các tr_* thay vì chờ xong rồi mới bắt đầu
    const teamWinP = mediaP.then((m) => loadTeamWin(team.name, team.id, m.win_list.map((r) => r[0]), f.from, f.to).catch(() => null));
    const pushP = rulesP.then((r) => loadPush(f.from, f.to, r).catch(() => null));
    const reqsP = loadPushRequests(isAdmin ? null : team.name).catch(() => null);
    const linesP = loadOrderList(team.name, f.from, f.to);
    const [orders, prevOrders, current, mix, spu, test, extra, media, top, lines, spuRows, rules, company, cost, rev, prevMix, prevRev] = await Promise.all([
      loadOrders(team.name, f.from, f.to), loadOrders(team.name, prev.from, prev.to), loadCurrent(team.name, f.from),
      loadMix(team.name, f.from, f.to), loadSpu(team.name, f.from, f.to), loadTest(team.name), loadExtra(team.name),
      mediaP, loadTop(team.name, f.from, f.to), linesP, loadSpuList(team.name, f.from, f.to),
      rulesP, rulesP.then((r) => loadCompanyClass(r.sales.slowBelow, r.sales.normalBelow)),
      showCost
        ? Promise.all([loadCost(team.name, f.from, f.to, "delivery", excl), loadCost(team.name, f.from, f.to, "order", excl)]).catch((e) => {
            if (isStmtTimeout(e)) return null;
            throw e;
          })
        : Promise.resolve(null),
      showCost ? loadRevMix(team.name, f.from, f.to, "order").catch(() => null) : Promise.resolve(null),
      loadMix(team.name, pm.from, pm.to).catch(() => null), showCost ? loadRevMix(team.name, pm.from, pm.to, "order").catch(() => null) : Promise.resolve(null),
    ]);
    if (spuRows.length && spuRows[0].length < 7) {
      return { missing: "Hàm tr_spu_list còn bản cũ. Chỉ cần chạy lại file 071_team_report_lists.sql (một file này) trong Supabase SQL Editor rồi tải lại trang; không chạy lại 067." };
    }
    const [qldh, pushData, pushReqs, teamWin, spuOrdByCode] = await Promise.all([
      qldhP, pushP, reqsP, teamWinP, buildSpuOrdByCode(lines),
    ]);
    return {
      empty: false as const,
      isAdmin,
      showCost,
      excl,
      filters: f,
      teams: teams.map((t) => ({ id: t.id, name: t.name })),
      team: { id: team.id, name: team.name },
      days,
      prev,
      today: todayVN(),
      orders, prevOrders, current, mix, spu, test, extra, media, top, lines, spuRows, spuOrdByCode,
      rules, company, cost, rev, prevMix, prevRev,
      qldh, pushData, pushReqs, teamWin,
    };
  } catch (e) {
    if (e instanceof MigrationMissing) return { missing: e.message };
    throw e;
  }
}
