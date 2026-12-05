"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/ncptsp-core/entries/rnd-library.handlers.ts
var rnd_library_handlers_exports = {};
__export(rnd_library_handlers_exports, {
  localRndLibraryPage: () => localRndLibraryPage
});
module.exports = __toCommonJS(rnd_library_handlers_exports);

// src/lib/date-range.ts
var DAY_MS = 864e5;
var shiftDay = (d, n) => new Date(Date.parse(d) + n * DAY_MS).toISOString().slice(0, 10);
function resolveRange(range, today) {
  const monthStart = `${today.slice(0, 8)}01`;
  if (range === "today") return { from: today, to: today };
  if (range === "this_month") return { from: monthStart, to: today };
  if (range === "last_month") {
    const end = shiftDay(monthStart, -1);
    return { from: `${end.slice(0, 8)}01`, to: end };
  }
  const n = Number(range);
  if ([7, 30, 90, 365].includes(n)) return { from: shiftDay(today, -(n - 1)), to: today };
  return null;
}

// packages/ncptsp-core/shim/next-cache.ts
var slots = /* @__PURE__ */ new Map();
var argKey = (args) => {
  try {
    return JSON.stringify(args) ?? "undefined";
  } catch {
    return String(args.length);
  }
};
function unstable_cache(fn, keyParts, opts) {
  const revalidate = typeof opts === "object" && opts && "revalidate" in opts ? Number(opts.revalidate) || 60 : 60;
  const prefix = keyParts?.join("\0") || `fn:${fn.name || "anon"}`;
  return (async (...args) => {
    const now = Date.now();
    const key = `${prefix}\0${argKey(args)}`;
    const hit = slots.get(key);
    if (hit && now < hit.exp) return hit.p;
    const p = Promise.resolve(fn(...args)).catch((e) => {
      slots.delete(key);
      throw e;
    });
    slots.set(key, { exp: now + revalidate * 1e3, p });
    if (slots.size > 400) {
      for (const [k, v] of slots) {
        if (now >= v.exp) slots.delete(k);
      }
      while (slots.size > 400) {
        const k = slots.keys().next().value;
        if (k === void 0) break;
        slots.delete(k);
      }
    }
    return p;
  });
}

// src/lib/supabase/admin.ts
var import_supabase_js = require("@supabase/supabase-js");

// src/lib/paging.ts
var PAGE_SIZE = 1e3;
var PARALLEL = 6;
var isTimeout = (e) => !!e && typeof e === "object" && (e.code === "57014" || /statement timeout/i.test(String(e.message ?? "")));
async function withRetry(run) {
  let res = await run();
  for (let n = 1; n <= 3 && res.error && isTimeout(res.error); n++) {
    await new Promise((r) => setTimeout(r, 1500 * n));
    res = await run();
  }
  return res;
}
var PAGE = PAGE_SIZE;
async function fetchAll(build) {
  const first = await withRetry(() => build(0, PAGE - 1));
  if (first.error) throw first.error;
  const out = [...first.data ?? []];
  if (!first.data || first.data.length < PAGE) return out;
  for (let i = PAGE; ; i += PAGE * PARALLEL) {
    const batch = await Promise.all(Array.from({ length: PARALLEL }, (_, k) => withRetry(() => build(i + k * PAGE, i + k * PAGE + PAGE - 1))));
    for (const { data, error } of batch) {
      if (error) throw error;
      out.push(...data ?? []);
      if (!data || data.length < PAGE) return out;
    }
  }
}

// src/lib/supabase/admin.ts
var admin = null;
function supabaseAdmin() {
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next kh\xF4ng d\xF9ng SUPABASE_SECRET_KEY \u2014 g\u1ECDi nh\u1EA7m fallback");
  }
  admin ??= (0, import_supabase_js.createClient)(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false }
  });
  return admin;
}
var schemaOf = (legacy) => process.env.DB_SCHEMA?.trim() || legacy;
var sb = {
  core: () => supabaseAdmin().schema(schemaOf("core")),
  social: () => supabaseAdmin().schema(schemaOf("social")),
  sales: () => supabaseAdmin().schema(schemaOf("sales")),
  rnd: () => supabaseAdmin().schema(schemaOf("rnd"))
};

// src/lib/cache-tags.ts
var TAG = {
  sync: "sync",
  // core.sync_runs (giờ cập nhật, lỗi đồng bộ trên sidebar)
  channels: "channels",
  // social.channels (danh sách kênh, Page ↔ team)
  metaToken: "meta-token",
  // trạng thái token Meta (debug_token)
  rndOptions: "rnd-options",
  // core.settings rnd_options (Cấu hình)
  teams: "teams",
  // core.teams
  profiles: "profiles",
  // core.profiles (danh sách người)
  spuData: "spu-data",
  // số liệu SPU đã gom (tóm tắt SKU, đơn hàng 30 ngày, danh mục) — xoá khi nhập tồn kho / đơn hàng
  handoffs: "handoffs"
  // tổng quan giao mẫu (phiếu + video + số bán) — xoá khi phân công / đổi trạng thái phiếu
};

// src/lib/tiktok/name.ts
var normTikTokName = (s) => s.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
var TT_NAME_PREFIX = "ttn:";

// src/lib/vn-date.ts
var VN_DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

// src/lib/db-gate.ts
var MAX = 3;
var running = 0;
var waiting = [];
var isTimeout2 = (e) => !!e && (e.code === "57014" || /statement timeout|canceling statement/i.test(e.message ?? ""));
async function heavyRpc(fn, retries = 1, waitMs = 1500) {
  let res = await heavyQuery(async () => await fn());
  for (let a = 0; a < retries && isTimeout2(res.error); a++) {
    await new Promise((r) => setTimeout(r, waitMs * (a + 1)));
    res = await heavyQuery(async () => await fn());
  }
  return res;
}
async function heavyQuery(fn) {
  if (running >= MAX) await new Promise((go) => waiting.push(go));
  else running++;
  try {
    return await fn();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

// src/lib/read-split.ts
var DAY = 864e5;
var isMissingFunction = (e) => {
  const x = e;
  return !!x && (x.code === "42883" || x.code === "PGRST202" || /could not find the function/i.test(x.message ?? ""));
};
function spans(from, to, maxDays) {
  const out = [];
  for (let a = from; a < to; a += maxDays * DAY) out.push([a, Math.min(to, a + maxDays * DAY)]);
  return out;
}
async function splitOnTimeout(from, to, depth, run) {
  try {
    return await run(from, to);
  } catch (e) {
    if (depth <= 0 || !isTimeout(e) || to - from <= DAY) throw e;
    const mid = from + Math.floor((to - from) / 2);
    const a = await splitOnTimeout(from, mid, depth - 1, run);
    return a.concat(await splitOnTimeout(mid, to, depth - 1, run));
  }
}

// src/lib/daily-sales.ts
var DAY2 = 864e5;
var JOB_POOL = 4;
var vnDay = (iso) => VN_DAY_FMT.format(new Date(iso));
var addDays = (d, n) => new Date(Date.parse(d) + n * DAY2).toISOString().slice(0, 10);
var CHANNEL_OF_SOURCE = [
  [/bao\s*hanh|bảo\s*hành/i, "bao_hanh"],
  [/tiktok\s*shop/i, "tiktok_shop"],
  [/tiktok/i, "tiktok"],
  [/shopee/i, "shopee"],
  [/zalo/i, "zalo"],
  [/facebook|live[-\s]*fb|messenger/i, "facebook"],
  [/instagram/i, "instagram"],
  [/pos|cửa\s*hàng|cua\s*hang|store/i, "cua_hang"],
  [/web/i, "web"]
];
var channelOfSource = (source) => {
  const s = String(source ?? "").normalize("NFC");
  return CHANNEL_OF_SOURCE.find(([re]) => re.test(s))?.[1] ?? "khac";
};
function pageOfTags(tags) {
  if (!tags) return "";
  const parts = tags.split(",").map((t) => t.trim());
  for (const t of parts) {
    const m = t.match(/^(?:page_id_)?(\d{6,})$/i);
    if (m) return m[1];
  }
  for (const t of parts) {
    const m = t.match(/^tiktok_business_(?!id_)(.+)$/i);
    if (m) return TT_NAME_PREFIX + normTikTokName(m[1]);
  }
  return "";
}
var winCache = null;
async function importWindow() {
  if (winCache && Date.now() - winCache.at < 6e4) return winCache.win;
  let win = null;
  try {
    const edge = async (asc) => {
      const { data, error } = await sb.sales().from("imported_order_lines").select("ordered_at").gt("price", 0).order("ordered_at", { ascending: asc }).limit(1);
      if (error) throw error;
      return data?.[0]?.ordered_at;
    };
    const [a, b] = await Promise.all([edge(true), edge(false)]);
    if (a && b) win = { from: vnDay(a), to: vnDay(b) };
  } catch {
    win = null;
  }
  winCache = { at: Date.now(), win };
  return win;
}
var chunks = (l, n) => {
  const o = [];
  for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n));
  return o;
};
var SPAN_DAYS = 92;
async function loadFileSales(codes, from, to) {
  const start = Date.parse(`${from}T00:00:00+07:00`), end = Date.parse(`${addDays(to, 1)}T00:00:00+07:00`);
  const run = async (a, b) => {
    const res = await heavyRpc(() => sb.sales().rpc("order_sales_json", { p_codes: codes, p_from: new Date(a).toISOString(), p_to: new Date(b).toISOString() }), 2, 1500);
    if (res.error) throw res.error;
    return res.data;
  };
  try {
    const parts = spans(start, end, SPAN_DAYS), got = [];
    for (let i = 0; i < parts.length; i += 3) got.push(...await Promise.all(parts.slice(i, i + 3).map(([a, b]) => splitOnTimeout(a, b, 3, run))));
    return got.flat().map(([code, date, source, tags, status, qty, revenue]) => ({ code, date, source, tags, status, qty: Number(qty ?? 0), revenue: Number(revenue ?? 0) }));
  } catch (e) {
    if (!isMissingFunction(e)) throw e;
    return loadFileLines(codes, from, to);
  }
}
async function loadFileLines(codes, from, to) {
  const read = (part, cols) => fetchAll((x, y) => {
    let sel = sb.sales().from("imported_order_lines").select(cols).gt("price", 0).gte("ordered_at", `${from}T00:00:00+07:00`).lte("ordered_at", `${to}T23:59:59+07:00`);
    if (part) sel = sel.in("code", part);
    return sel.order("order_id").order("sku").range(x, y);
  });
  const parts = codes ? chunks(codes, 100) : [null], out = [];
  for (let i = 0; i < parts.length; i += JOB_POOL) {
    await Promise.all(parts.slice(i, i + JOB_POOL).map(async (part) => {
      const rows = await read(part, "code, ordered_at, qty, price, status, source, tags").catch((e) => {
        if (!/\btags\b.*does not exist/i.test(String(e?.message ?? ""))) throw e;
        return read(part, "code, ordered_at, qty, price, status, source");
      });
      for (const l of rows) out.push({ code: l.code, date: vnDay(l.ordered_at), source: l.source, tags: l.tags ?? null, status: l.status, qty: Number(l.qty ?? 0), revenue: Number(l.price ?? 0) * Number(l.qty ?? 0) });
    }));
  }
  return out;
}
var salesCached = unstable_cache(
  async (q, day) => {
    void day;
    return loadDailySalesDb(q);
  },
  ["daily-sales", "v1"],
  { tags: [TAG.spuData], revalidate: 21600 }
);
async function loadDailySalesDb(q) {
  const today = vnDay((/* @__PURE__ */ new Date()).toISOString());
  const to = q.to && q.to < today ? q.to : today;
  if (to < q.from) return [];
  const codes = q.codes ? [...new Set(q.codes.map((c) => c.toUpperCase()))] : null;
  if (codes && !codes.length) return [];
  const win = await importWindow();
  const fileFrom = win ? q.from > win.from ? q.from : win.from : null, fileTo = win ? to < win.to ? to : win.to : null;
  const useFile = !!(win && fileFrom && fileTo && fileFrom <= fileTo);
  const syncRanges = [];
  if (!useFile) syncRanges.push([q.from, to]);
  else {
    if (q.from < win.from) syncRanges.push([q.from, addDays(win.from, -1) < to ? addDays(win.from, -1) : to]);
    if (to > win.to) syncRanges.push([addDays(win.to, 1) > q.from ? addDays(win.to, 1) : q.from, to]);
  }
  const out = [];
  const keepCh = (ch) => q.channels?.length ? q.channels.includes(ch) : q.keepWarranty || ch !== "bao_hanh";
  const keepPage = (p) => !q.pageIds || q.pageIds.includes(p);
  const jobs = [];
  for (const [a, b] of syncRanges) {
    for (const part of codes ? chunks(codes, 100) : [null]) {
      jobs.push(async () => {
        const read = (cols) => fetchAll((x, y) => {
          let sel = sb.sales().from("daily_sales").select(cols).gte("date", a).lte("date", b);
          if (part) sel = sel.in("code", part);
          return sel.order("date").order("code").range(x, y);
        });
        const rows = await read("code, date, page_id, channel, qty_sold, qty_returned, revenue, returned_value, cost, returned_cost").catch(() => read("code, date, page_id, channel, qty_sold, qty_returned"));
        for (const r of rows) {
          const ch = r.channel ?? "khac", page = r.page_id ?? "";
          if (!keepCh(ch) || !keepPage(page)) continue;
          out.push({
            code: String(r.code).toUpperCase(),
            date: r.date,
            page_id: page,
            channel: ch,
            qty_sold: Number(r.qty_sold ?? 0),
            qty_returned: Number(r.qty_returned ?? 0),
            fromFile: false,
            revenue: Number(r.revenue ?? 0),
            returned_value: Number(r.returned_value ?? 0),
            cost: Number(r.cost ?? 0),
            returned_cost: Number(r.returned_cost ?? 0)
          });
        }
      });
    }
  }
  for (let i = 0; i < jobs.length; i += JOB_POOL) await Promise.all(jobs.slice(i, i + JOB_POOL).map((run) => run()));
  if (useFile) {
    for (const l of await loadFileSales(codes, fileFrom, fileTo)) {
      if (/hủy|huỷ/i.test(l.status ?? "")) continue;
      const ch = channelOfSource(l.source), page = pageOfTags(l.tags);
      if (!keepCh(ch) || !keepPage(page)) continue;
      out.push({
        code: l.code.toUpperCase(),
        date: l.date,
        page_id: page,
        channel: ch,
        qty_sold: l.qty,
        qty_returned: 0,
        fromFile: true,
        revenue: l.revenue,
        returned_value: 0,
        cost: 0,
        returned_cost: 0
      });
    }
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
}

// src/lib/data.ts
function todayVN() {
  return VN_DAY_FMT.format(/* @__PURE__ */ new Date());
}
var CHANNELS = {
  facebook: "Facebook",
  tiktok_shop: "TikTok Shop",
  tiktok: "TikTok",
  shopee: "Shopee",
  web: "Web",
  cua_hang: "C\u1EEDa h\xE0ng",
  zalo: "Zalo",
  instagram: "Instagram",
  khac: "Kh\xE1c",
  bao_hanh: "B\u1EA3o h\xE0nh"
};
var one = (v) => Array.isArray(v) ? v[0] : v;
var isDate = (v) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
function parseFilters(sp) {
  let range = one(sp.range) ?? "30";
  let from, to;
  if (range === "custom" && isDate(one(sp.from)) && isDate(one(sp.to))) {
    from = one(sp.from);
    to = one(sp.to);
    if (from > to) [from, to] = [to, from];
  } else {
    let r = resolveRange(range, todayVN());
    if (!r) {
      range = "30";
      r = resolveRange("30", todayVN());
    }
    ({ from, to } = r);
  }
  const channels = (one(sp.channels) ?? "").split(",").filter((c) => c in CHANNELS);
  const teams = (one(sp.team) ?? "").split(",").filter(Boolean);
  return { from, to, range, scope: one(sp.scope) ?? "all", teams, channels };
}
function scopePageIds(f, myPageIds) {
  if (f.teams.length) {
    const picked = !f.scope || f.scope === "all" || f.scope === "mine" ? myPageIds : f.scope.split(",").filter((id) => myPageIds.includes(id));
    return picked.length ? picked : ["__none__"];
  }
  if (!f.scope || f.scope === "all") return null;
  if (f.scope === "mine") return myPageIds;
  return f.scope.split(",").filter(Boolean);
}
var getAccounts = unstable_cache(async () => {
  const { data, error } = await sb.social().from("channels").select("id, name, platform, team_id").eq("is_active", true).order("created_at").order("id");
  if (error) throw error;
  return data.map((a, i) => ({ ...a, color: `var(--series-${i % 8 + 1})` }));
}, ["accounts"], { tags: [TAG.channels], revalidate: 3600 });
async function getPostsPage(channelIds, from, to, sort, page, size, sku = "all", kind = "all", codes, minViews, search) {
  const first = (page - 1) * size;
  let q = sb.social().from("posts").select("id, channel_id, published_at, kind, message, hashtags, product_codes, unknown_codes, content_line, concept, staff_code, permalink_url, thumbnail_url, views, viewers, reactions, comments, shares, clicks, video_views", { count: "exact" }).in("channel_id", channelIds).gte("published_at", `${from}T00:00:00+07:00`).lte("published_at", `${to}T23:59:59+07:00`);
  if (sku === "with") q = q.neq("product_codes", "{}");
  else if (sku === "without") q = q.eq("product_codes", "{}");
  else if (sku === "unknown") q = q.neq("unknown_codes", "{}");
  if (kind === "video") q = q.in("kind", ["video", "reel"]);
  if (codes) {
    if (!codes.length) return { posts: [], total: 0 };
    q = q.overlaps("product_codes", codes);
  }
  const term = (search ?? "").replace(/[,()"'\\%*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (term) {
    const conds = [`message.ilike.*${term}*`];
    if (/^#?[A-Za-z]{1,4}\d{3,}$/.test(term)) conds.push(`product_codes.cs.{${term.replace(/^#/, "").toUpperCase()}}`);
    if (term.length >= 2) {
      const [{ data: named }, { data: namedOwn }] = await Promise.all([
        sb.sales().from("catalog").select("code").ilike("name", `%${term}%`).limit(60),
        sb.sales().from("spu_images").select("code").ilike("name", `%${term}%`).limit(60)
        // tên từ file Sapo (migration 054)
      ]);
      const codes2 = [...new Set([...named ?? [], ...namedOwn ?? []].map((r) => String(r.code).toUpperCase().split("-")[0]))];
      if (codes2.length) conds.push(`product_codes.ov.{${codes2.join(",")}}`);
    }
    q = q.or(conds.join(","));
  }
  if (typeof minViews === "number") q = q.gte("views", minViews);
  else if (minViews) {
    const cols = { views: "views", viewers: "viewers", reactions: "reactions", clicks: "clicks" };
    const conds = minViews.rules.filter((r) => r.op === ">=" && r.metric in cols);
    if (minViews.match === "any" && conds.length) q = q.or(conds.map((r) => `${cols[r.metric]}.gte.${r.value}`).join(","));
    else for (const r of conds) q = q.gte(cols[r.metric], r.value);
  }
  const { data, count, error } = await q.order(sort, { ascending: false, nullsFirst: false }).order("published_at", { ascending: false }).order("id").range(first, first + size - 1);
  if (error) throw error;
  return { posts: data ?? [], total: count ?? 0 };
}
var getPostsPageCached = unstable_cache(getPostsPage, ["posts-page", "v1"], { tags: [TAG.sync], revalidate: 21600 });
var getLatestSyncLogs = unstable_cache(async () => {
  const { data, error } = await sb.core().from("sync_runs").select("job, channel_id, status, message, finished_at").order("started_at", { ascending: false }).limit(200);
  if (error) throw error;
  const seen = /* @__PURE__ */ new Map();
  for (const l of data) {
    const key = `${l.job}|${l.channel_id ?? ""}`;
    if (!seen.has(key)) seen.set(key, l);
  }
  return [...seen.values()];
}, ["sync-logs"], { tags: [TAG.sync], revalidate: 600 });

// src/lib/platforms.ts
var PLATFORMS = {
  facebook: { label: "Facebook", color: "var(--series-1)", connected: true },
  instagram: { label: "Instagram", color: "var(--series-2)", connected: false },
  tiktok: { label: "TikTok", color: "var(--series-3)", connected: true },
  youtube: { label: "YouTube", color: "var(--series-4)", connected: true }
};

// src/lib/eval/data.ts
async function listEvaluationResults() {
  const [{ data, error }, { data: decided, error: dErr }] = await Promise.all([
    sb.rnd().from("evaluations").select("code, result, product_id, product:products(name)"),
    sb.rnd().from("current_decisions").select("product_id, result")
  ]);
  if (error) throw error;
  if (dErr) throw dErr;
  const confirmedOf = new Map((decided ?? []).map((d) => [d.product_id, d.result]));
  return data.map((e) => ({
    code: e.code,
    product_id: e.product_id,
    name: e.product?.name ?? null,
    result: (e.product_id ? confirmedOf.get(e.product_id) : void 0) ?? e.result
  }));
}

// src/lib/eval/rules.ts
var WIN_RESULTS = ["win", "win_traffic", "win_sp"];
var isWinResult = (r) => !!r && WIN_RESULTS.includes(r);

// src/lib/rnd-video.ts
async function getRndChannels() {
  const { data, error } = await sb.social().from("channels").select("id, name, platform").eq("is_active", true).eq("is_rnd", true).order("created_at");
  if (error) return error.code === "42703" || error.code === "PGRST204" ? null : (() => {
    throw error;
  })();
  return (data ?? []).map((c, i) => ({ id: c.id, name: c.name, platform: c.platform, color: `var(--series-${i % 8 + 1})` }));
}
var RESULT_FILTERS = {
  all: "T\u1EA5t c\u1EA3",
  any_win: "M\u1ECDi lo\u1EA1i WIN",
  win: "WIN",
  win_traffic: "WIN TRAFFIC",
  testing: "\u0110ang test",
  fail: "FAIL"
};
async function codeInfos() {
  const [evals, { data: prods }, { data: taken }] = await Promise.all([
    listEvaluationResults(),
    fetchAll((a, b) => sb.rnd().from("products").select("id, code, name, source_url").not("code", "is", null).order("id").range(a, b)).then((data) => ({ data })),
    // phân trang: bảng > 1.000 hồ sơ
    sb.rnd().from("product_events").select("product_id").eq("action", "source_taken")
  ]);
  const takenBy = /* @__PURE__ */ new Map();
  for (const t of taken ?? []) takenBy.set(t.product_id, (takenBy.get(t.product_id) ?? 0) + 1);
  const out = /* @__PURE__ */ new Map();
  for (const p of prods ?? []) {
    out.set(p.code.toUpperCase(), {
      result: null,
      productId: p.id,
      name: p.name ?? null,
      sourceUrl: p.source_url || null,
      taken: takenBy.get(p.id) ?? 0
    });
  }
  for (const e of evals) {
    const cur = out.get(e.code.toUpperCase());
    if (cur) cur.result = e.result;
    else out.set(e.code.toUpperCase(), { result: e.result, productId: e.product_id, name: e.name, sourceUrl: null, taken: 0 });
  }
  return out;
}
function filterCodes(infos, result, onlySource) {
  if (result === "all" && !onlySource) return null;
  const ok = (r) => result === "all" ? true : result === "any_win" ? isWinResult(r) : r === result;
  return [...infos.entries()].filter(([, i]) => ok(i.result) && (!onlySource || !!i.sourceUrl)).map(([c]) => c);
}
var isMissingTable = (e) => !!e && (e.code === "PGRST205" || e.code === "42P01");
async function cardProducts(posts, infos) {
  const postIds = posts.map((p) => p.id);
  const { data: links, error: lErr } = postIds.length ? await sb.social().from("post_links").select("post_id, product_id").in("post_id", postIds) : { data: [], error: null };
  if (lErr && !isMissingTable(lErr)) throw lErr;
  const { data: mcodes, error: mErr } = postIds.length ? await sb.social().from("post_codes").select("post_id, code").in("post_id", postIds) : { data: [], error: null };
  if (mErr && !isMissingTable(mErr)) throw mErr;
  const manualOf = new Set((mcodes ?? []).map((m) => `${m.post_id}|${String(m.code).toUpperCase()}`));
  const linkIds = [...new Set((links ?? []).map((l) => l.product_id))];
  const codes = [...new Set(posts.flatMap((p) => p.product_codes.map((c) => c.toUpperCase())))];
  const [byId, byCode] = await Promise.all([
    linkIds.length ? sb.rnd().from("products").select("id, code, st_code, name, source_url, expected_price").in("id", linkIds) : { data: [] },
    codes.length ? sb.rnd().from("products").select("id, code, st_code, name, source_url, expected_price").in("code", codes) : { data: [] }
  ]);
  const prodById = /* @__PURE__ */ new Map();
  const prodByCode = /* @__PURE__ */ new Map();
  for (const p of [...byId.data ?? [], ...byCode.data ?? []]) {
    prodById.set(p.id, p);
    if (p.code) prodByCode.set(p.code.toUpperCase(), p);
  }
  const [{ data: ev }] = await Promise.all([
    prodById.size ? sb.rnd().from("product_events").select("product_id").eq("action", "source_taken").in("product_id", [...prodById.keys()]) : { data: [] }
  ]);
  const takenById = /* @__PURE__ */ new Map();
  for (const e of ev ?? []) takenById.set(e.product_id, (takenById.get(e.product_id) ?? 0) + 1);
  const priceOf = (p, code) => {
    if (p?.expected_price && Number(p.expected_price) > 0) return { price: Number(p.expected_price), kind: "du_kien" };
    void code;
    return { price: null, kind: null };
  };
  const linksOf = /* @__PURE__ */ new Map();
  for (const l of links ?? []) linksOf.set(l.post_id, [...linksOf.get(l.post_id) ?? [], l.product_id]);
  const out = /* @__PURE__ */ new Map();
  for (const post of posts) {
    const list = [];
    const seen = /* @__PURE__ */ new Set();
    const add = (code, prod, manual, manualCode = false) => {
      const id = prod?.id ?? null, key = id ?? code ?? "";
      if (!key || seen.has(key)) return;
      seen.add(key);
      const info = code ? infos.get(code) : void 0;
      const pr = priceOf(prod, code);
      list.push({
        key,
        label: code ?? prod?.st_code ?? "\u2014",
        name: prod?.name ?? info?.name ?? null,
        result: info?.result ?? null,
        productId: id,
        sourceUrl: prod?.source_url || info?.sourceUrl || null,
        taken: id ? takenById.get(id) ?? info?.taken ?? 0 : info?.taken ?? 0,
        price: pr.price,
        priceKind: pr.kind,
        manual,
        manualCode
      });
    };
    for (const pid of linksOf.get(post.id) ?? []) {
      const p = prodById.get(pid);
      if (p) add(p.code?.toUpperCase() ?? null, p, true);
    }
    for (const c of post.product_codes) {
      const code = c.toUpperCase();
      add(code, prodByCode.get(code), false, manualOf.has(`${post.id}|${code}`));
    }
    out.set(post.id, list);
  }
  return out;
}

// src/lib/trend.ts
var diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function trendOf(snaps, maxDays = 14) {
  const s = [...snaps].sort((x, y) => x.date.localeCompare(y.date));
  const days = [];
  for (let i = 1; i < s.length; i++) {
    const gap = Math.max(1, diffDays(s[i - 1].date, s[i].date));
    const gain = Math.max(0, s[i].views - s[i - 1].views) / gap;
    for (let k = gap - 1; k >= 0; k--) {
      const d = new Date(Date.parse(s[i].date) - k * 864e5).toISOString().slice(0, 10);
      days.push({ date: d, gain: Math.round(gain) });
    }
  }
  const last = days.slice(-maxDays);
  const totals = s.slice(-maxDays);
  if (last.length < 2) return { totals, days: last, direction: "none", changePct: null };
  const half = Math.floor(last.length / 2);
  const sum = (a) => a.reduce((t, x) => t + x.gain, 0);
  const prev = sum(last.slice(last.length - 2 * half, last.length - half)), cur = sum(last.slice(last.length - half));
  if (prev === 0 && cur === 0) return { totals, days: last, direction: "flat", changePct: 0 };
  if (prev === 0) return { totals, days: last, direction: "up", changePct: null };
  const pct = (cur - prev) / prev * 100;
  return { totals, days: last, direction: pct > 10 ? "up" : pct < -10 ? "down" : "flat", changePct: pct };
}

// src/lib/post-trends.ts
async function postTrends(postIds) {
  const out = /* @__PURE__ */ new Map();
  if (!postIds.length) return out;
  const since = new Date(Date.now() - 17 * 864e5).toISOString().slice(0, 10);
  const { data, error } = await sb.social().from("post_daily").select("post_id, date, views").in("post_id", postIds).gte("date", since).order("date");
  if (error) return out;
  const by = /* @__PURE__ */ new Map();
  for (const r of data ?? []) by.set(r.post_id, [...by.get(r.post_id) ?? [], { date: r.date, views: Number(r.views) }]);
  for (const [id, snaps] of by) out.set(id, trendOf(snaps));
  return out;
}

// src/lib/rnd-library-page.ts
var SORTS = { views: true, published_at: true, reactions: true, video_views: true, comments: true };
var CARD_SIZES = { s: true, m: true, l: true };
var PAGE_SIZE2 = 30;
async function localRndLibraryPage(user, sp) {
  const f = parseFilters(sp);
  const sort = sp.sort in SORTS ? sp.sort : "views";
  const result = sp.result in RESULT_FILTERS ? sp.result : "all";
  const onlySource = sp.source === "1";
  const size = sp.size in CARD_SIZES ? sp.size : "m";
  const allChannels = await getRndChannels();
  if (allChannels === null || !allChannels.length) {
    return {
      empty: true,
      noMigration: allChannels === null,
      isAdmin: user.role === "admin",
      canLink: user.role === "admin" || user.role === "rnd"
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
  let res = ids.length ? await getPostsPage(ids, f.from, f.to, sort, wantPage, PAGE_SIZE2, "all", "video", codes ?? void 0) : { posts: [], total: 0 };
  const pages = Math.max(1, Math.ceil(res.total / PAGE_SIZE2));
  const page = Math.min(wantPage, pages);
  if (page !== wantPage && ids.length) res = await getPostsPage(ids, f.from, f.to, sort, page, PAGE_SIZE2, "all", "video", codes ?? void 0);
  const { posts, total } = res;
  const [cards, trends] = await Promise.all([cardProducts(posts, infos), postTrends(posts.map((p) => p.id))]);
  return {
    empty: false,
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
    trends: Object.fromEntries(trends)
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localRndLibraryPage
});
//# sourceMappingURL=rnd-library-bundle.cjs.map
