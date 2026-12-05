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

// packages/ncptsp-core/entries/qlhn.handlers.ts
var qlhn_handlers_exports = {};
__export(qlhn_handlers_exports, {
  localQlhnLines: () => localQlhnLines,
  localQlhnLinesView: () => localQlhnLinesView,
  localQlhnPage: () => localQlhnPage
});
module.exports = __toCommonJS(qlhn_handlers_exports);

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
function supabaseOrders() {
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next kh\xF4ng d\xF9ng ORDERS_SUPABASE_SECRET_KEY \u2014 g\u1ECDi nh\u1EA7m fallback");
  }
  return (0, import_supabase_js.createClient)(process.env.ORDERS_SUPABASE_URL, process.env.ORDERS_SUPABASE_SECRET_KEY, {
    auth: { persistSession: false }
  });
}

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
  const o2 = [];
  for (let i = 0; i < l.length; i += n) o2.push(l.slice(i, i + n));
  return o2;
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
var DAY_MS2 = 864e5;
function todayVN() {
  return VN_DAY_FMT.format(/* @__PURE__ */ new Date());
}
function addDays2(date, n) {
  return new Date(Date.parse(date) + n * DAY_MS2).toISOString().slice(0, 10);
}
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS2) + 1;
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

// src/lib/tags.ts
var TEST_SHAPE = /^t(?:[1-9][0-9]{4,}|[a-z]{1,2}[0-9]+)$/;
var isTestCode = (code) => TEST_SHAPE.test(code.toLowerCase());

// packages/ncptsp-core/shim/session-worker.ts
var import_node_async_hooks = require("node:async_hooks");

// src/lib/roles.ts
var ROLE_LABELS = {
  admin: "Qu\u1EA3n l\xFD",
  rnd: "R&D",
  design3d: "Thi\u1EBFt k\u1EBF 3D",
  media: "Media"
};
var ROLES = Object.keys(ROLE_LABELS);

// packages/ncptsp-core/shim/session-worker.ts
var mutUserAls = new import_node_async_hooks.AsyncLocalStorage();
var canSeeProfit = (u) => u.role === "admin";

// src/lib/rnd-options.ts
var CYCLE = [1, 13, 3, 15, 9, 16, 4, 12, 7, 14, 2, 17];
var o = (values) => values.map((value, i) => ({ value, color: CYCLE[i % CYCLE.length] }));
var DEFAULT_OPTIONS = {
  line: o(["Nh\u1EABn", "D\xE2y chuy\u1EC1n", "L\u1EAFc", "M\u1EB7t d\xE2y", "B\xF4ng tai", "Ki\u1EC1ng", "Charm"]),
  material: o(["B\u1EA1c S925", "B\u1EA1c S999", "V\xE0ng 10K", "V\xE0ng 14K", "V\xE0ng 18K"]),
  stone: o(["Moissanite", "CZ", "Sapphire", "Ruby", "Aquamarine", "Ng\u1ECDc trai", "Th\u1EA1ch anh", "Kh\xF4ng \u0111\xE1"]),
  color: o(["Xi v\xE0ng tr\u1EAFng", "Xi v\xE0ng v\xE0ng", "Xi v\xE0ng h\u1ED3ng"]),
  unit: o(["Chi\u1EBFc", "\u0110\xF4i", "B\u1ED9"]),
  supplier: o(["ENSHIDO"]),
  ref_platform: o(["Instagram", "Facebook", "TikTok", "Douyin", "Pinterest", "Etsy", "Shopee", "Website", "Kh\xE1c"]),
  source_status: [{ value: "Ch\u01B0a c\xF3", color: 18 }, { value: "\u0110\xE3 c\xF3 source", color: 2 }],
  order_status: [
    { value: "Ch\u01B0a \u0111\u1EB7t", color: 18, flag: "draft" },
    { value: "\u0110\xE3 \u0111\u1EB7t h\xE0ng", color: 4 },
    // đã có sẵn 3D nên đặt xưởng = chốt đúc luôn (tên cũ "Chốt đúc")
    { value: "Ho\xE0n th\xE0nh m\u1EABu", color: 1, flag: "done" },
    { value: "Hu\u1EF7", color: 8, flag: "cancel" }
  ],
  media_type: o(["Quay video tr\xEAn tay", "Quay ch\u1EBF t\xE1c", "Quay s\u1EA3n ph\u1EA9m", "Ch\u1EE5p s\u1EA3n ph\u1EA9m", "Quay review"]),
  kill_reason: o(["Tr\xF9ng m\u1EABu", "Gi\xE1 v\u1ED1n cao", "Kh\xF3 s\u1EA3n xu\u1EA5t", "3D kh\xF4ng \u0111\u1EA1t", "Kh\xF4ng c\xF3 ngu\u1ED3n \u0111\xE1", "Traffic th\u1EA5p", "Kh\xE1c"]),
  review: [{ value: "T\u1ED1t", color: 2 }, { value: "Trung b\xECnh", color: 3 }, { value: "K\xE9m", color: 5 }]
};

// src/lib/pipeline-constants.ts
var PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
var APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
var APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
var GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));

// src/lib/pipeline.ts
var allTeams = unstable_cache(async () => {
  const { data, error } = await sb.core().from("teams").select("id, name, is_active").order("name");
  if (error) throw error;
  return data;
}, ["teams"], { tags: [TAG.teams], revalidate: 3600 });
async function getTeams(activeOnly = false) {
  const all = await allTeams();
  return activeOnly ? all.filter((t) => t.is_active) : all;
}
var getAllProfiles = unstable_cache(async () => {
  const { data, error } = await sb.core().from("profiles").select("id, full_name, role, is_active, team_id").order("full_name");
  if (error) throw error;
  return data;
}, ["profiles-basic", "v2"], { tags: [TAG.profiles], revalidate: 3600 });
var rndOptionsRaw = unstable_cache(async () => {
  const { data } = await sb.core().from("settings").select("value").eq("key", "rnd_options").maybeSingle();
  return data?.value ?? {};
}, ["rnd-options"], { tags: [TAG.rndOptions], revalidate: 3600 });

// src/lib/kpi-constants.ts
var KPI_METRICS = {
  views: { label: "L\u01B0\u1EE3t xem", unit: "", group: "traffic", hint: "T\u1ED5ng l\u01B0\u1EE3t xem c\xE1c b\xE0i g\u1EAFn m\xE3" },
  viewers: { label: "Ng\u01B0\u1EDDi xem", unit: "", group: "traffic", hint: "C\u1ED9ng d\u1ED3n ng\u01B0\u1EDDi xem c\xE1c b\xE0i" },
  reactions: { label: "C\u1EA3m x\xFAc", unit: "", group: "traffic", hint: "Like, love... tr\xEAn c\xE1c b\xE0i" },
  clicks: { label: "L\u01B0\u1EE3t nh\u1EA5p", unit: "", group: "traffic", hint: "Nh\u1EA5p v\xE0o b\xE0i/link" },
  engagement_rate: { label: "T\u1EC9 l\u1EC7 t\u01B0\u01A1ng t\xE1c", unit: "%", group: "traffic", hint: "(C\u1EA3m x\xFAc + l\u01B0\u1EE3t nh\u1EA5p) \xF7 ng\u01B0\u1EDDi xem" },
  ctr: { label: "CTR", unit: "%", group: "traffic", hint: "L\u01B0\u1EE3t nh\u1EA5p \xF7 l\u01B0\u1EE3t xem" },
  qty_net: { label: "SL b\xE1n thu\u1EA7n", unit: "", group: "sales", hint: "S\u1ED1 l\u01B0\u1EE3ng b\xE1n tr\u1EEB ho\xE0n, theo ph\u1EA1m vi c\u1EE7a phi\xEAn" },
  conversion: { label: "Chuy\u1EC3n \u0111\u1ED5i", unit: "%", group: "sales", hint: "SL b\xE1n thu\u1EA7n \xF7 ng\u01B0\u1EDDi xem" }
};
var KPI_OPS = { ">=": "\u2265", "<=": "\u2264" };
function parseRules(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return "C\u1EA7n \xEDt nh\u1EA5t 1 \u0111i\u1EC1u ki\u1EC7n KPI";
  const out = [];
  for (const r of raw) {
    const metric = r?.metric, op = r?.op, value = Number(r?.value);
    if (!(metric in KPI_METRICS)) return `Ch\u1EC9 s\u1ED1 kh\xF4ng h\u1EE3p l\u1EC7: ${metric}`;
    if (!(op in KPI_OPS)) return `Ph\xE9p so s\xE1nh kh\xF4ng h\u1EE3p l\u1EC7: ${op}`;
    if (!Number.isFinite(value) || value < 0) return `Ng\u01B0\u1EE1ng c\u1EE7a "${KPI_METRICS[metric].label}" ph\u1EA3i l\xE0 s\u1ED1 \u2265 0`;
    out.push({ metric, op, value });
  }
  return out;
}

// src/lib/spu-tracking.ts
var DEFAULT_SPU_RULES = {
  // Phân loại bán THEO SỐ LƯỢNG BÁN 30 NGÀY GẦN NHẤT (SL) (kể cả SPU hết hàng vẫn bán; Tồn xấu chỉ tính SPU còn hàng):
  //   SL < 0 → Khác · SL = 0 → Tồn xấu · SL < slowBelow → Bán chậm · SL < normalBelow → Bán thường · còn lại → Bán chạy
  sales: { slowBelow: 20, normalBelow: 60 },
  // QUY TẮC WIN DUY NHẤT (biên bản họp R&D × ĐVKD 21/10/2026), dùng chung cho Dashboard và trang Theo dõi đẩy hàng — chỉnh ở trang KPI.
  // "Ngày đầu" = bài (video) ĐẦU TIÊN của SPU trong kỳ đang lọc. Win Traffic: lượt xem VÀ bình luận cộng dồn các bài trong `traffic.days` ngày đầu;
  // Win Đơn hàng: số sản phẩm bán (thuần) trong `order.days` ngày kể từ bài đầu tiên; Ngôi sao = đạt cả hai.
  win: { traffic: { days: 3, views: 1e5, comments: 0 }, order: { days: 7, qty: 30 } },
  // comments = 0: không xét bình luận (chỉ còn lượt xem trong N ngày); đặt > 0 ở Cài đặt nếu muốn xét lại
  // Video Win: tiêu chí chấm RIÊNG TỪNG VIDEO (chỉ số của chính video đó) — dùng ở danh sách video của mẫu, Đẩy mẫu ĐVKD và ngăn video của SPU
  video: { rules: [{ metric: "views", op: ">=", value: 3e4 }, { metric: "viewers", op: ">=", value: 3e3 }], match: "all" },
  // Gợi ý "Đẩy video": còn hàng, tồn nhiều / tồn lâu mà số video còn ít
  // Gợi ý "Cần lên video": còn hàng nhiều (hoặc tồn lâu) mà ít / chưa có video
  push: { minStock: 40, minAgeDays: 60, maxVideos: 2 },
  // Hết / sắp hết hàng: tồn thấp hơn số ngày bán dự trữ (tính theo tốc độ bán 30 ngày) hoặc dưới số lượng tối thiểu
  // minSold: SPU thường (chưa Win) cũng được gợi ý đẩy SX nếu bán từ mức này / 30 ngày mà sắp hết hàng
  restock: { coverDays: 15, minUnits: 10, minSold: 20 }
};
function saleFlags(stock, sl, R) {
  const inStock = stock > 0;
  return {
    inStock,
    active: inStock || sl !== null && sl > 0,
    other: sl !== null && sl < 0,
    bad: inStock && sl !== null && sl === 0,
    slow: sl !== null && sl > 0 && sl < R.sales.slowBelow,
    normal: sl !== null && sl >= R.sales.slowBelow && sl < R.sales.normalBelow,
    hot: sl !== null && sl >= R.sales.normalBelow
  };
}

// src/lib/spu-rules.ts
var SPU_RULES_KEY = "spu_rules";
var num = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
function salesRules(v) {
  const d = DEFAULT_SPU_RULES.sales;
  const slowBelow = Math.max(1, Math.round(num(v?.slowBelow, d.slowBelow)));
  const normalBelow = Math.round(num(v?.normalBelow, d.normalBelow));
  return normalBelow > slowBelow ? { slowBelow, normalBelow } : d;
}
function winRules(v) {
  const d = DEFAULT_SPU_RULES.win;
  const t = v?.traffic ?? {}, o2 = v?.order ?? {};
  const int = (x, def, min, max = 1e9) => Math.min(max, Math.max(min, Math.round(num(x, def, min))));
  return {
    traffic: { days: int(t?.days, d.traffic.days, 1, 30), views: int(t?.views, d.traffic.views, 1), comments: int(t?.comments, d.traffic.comments, 0) },
    order: { days: int(o2?.days, d.order.days, 1, 30), qty: int(o2?.qty, d.order.qty, 1) }
  };
}
function mergeSpuRules(saved) {
  const s = saved ?? {};
  const d = DEFAULT_SPU_RULES;
  const videoRules = parseRules(s.video?.rules);
  return {
    ...d,
    sales: salesRules(s.sales),
    win: winRules(s.win),
    video: { rules: typeof videoRules === "string" ? d.video.rules : videoRules, match: s.video?.match === "any" ? "any" : "all" }
  };
}
async function loadSpuRules() {
  const { data } = await sb.core().from("settings").select("value").eq("key", SPU_RULES_KEY).maybeSingle();
  return mergeSpuRules(data?.value);
}

// src/lib/team-report.ts
var MigrationMissing = class extends Error {
};
async function rpc(fn, args) {
  const { data, error } = await heavyRpc(() => sb.sales().rpc(fn, args), 2, 2e3);
  if (error) {
    if (error.code === "PGRST202" || /could not find the function/i.test(error.message)) throw new MigrationMissing("Ch\u01B0a ch\u1EA1y \u0111\u1EE7 migration 067 \u0111\u1EBFn 072 (h\xE0m sales.tr_*).");
    throw error;
  }
  return data;
}
var CACHE_V = "v110";
var cached = (key, fn) => unstable_cache(fn, ["team-report", CACHE_V, key], { tags: [TAG.spuData], revalidate: 21600 })();
var loadOrders = (team, from, to) => cached(`orders|${team}|${from}|${to}`, () => rpc("tr_orders", { p_team: team, p_from: from, p_to: to }));
var loadCurrent = (team, from) => cached(`current|${team}|${from}`, () => rpc("tr_current", { p_team: team, p_from: from }));
var loadMix = (team, from, to) => cached(`mix|${team}|${from}|${to}`, () => rpc("tr_mix", { p_team: team, p_from: from, p_to: to }));
var loadSpu = (team, from, to) => cached(`spu|${team}|${from}|${to}`, () => rpc("tr_spu", { p_team: team, p_from: from, p_to: to }));
var loadOrderStaff = (team, from, to, orderIds) => cached(`ostaff|${team}|${from}|${to}|${orderIds.length}`, async () => {
  const ids = [...new Set(orderIds)], out = {};
  for (let i = 0; i < ids.length; i += 150) {
    const part = ids.slice(i, i + 150);
    const rows = await fetchAll((a, b) => sb.sales().from("imported_order_lines").select("order_id, staff").in("order_id", part).order("order_id").order("sku").order("seq").range(a, b));
    for (const r of rows) {
      const name = r.staff?.trim();
      if (name) out[r.order_id] = name;
    }
  }
  return out;
});
var loadOrderList = (team, from, to) => cached(`olist|${team}|${from}|${to}`, () => rpc("tr_order_list", { p_team: team, p_from: from, p_to: to }));
var loadSpuList = (team, from, to) => cached(`spulist|${team}|${from}|${to}`, () => rpc("tr_spu_list", { p_team: team, p_from: from, p_to: to }));
var loadTop = (team, from, to) => cached(`top|${team}|${from}|${to}`, () => rpc("tr_top", { p_team: team, p_from: from, p_to: to, p_n: 15 }));
var loadMedia = (team, from, to) => cached(`media|${team}|${from}|${to}`, () => rpc("tr_media", { p_team: team, p_from: from, p_to: to }));
var loadRevMix = (team, from, to, by) => cached(`revmix|${by}|${team}|${from}|${to}`, () => rpc("tr_revenue_mix", { p_team: team, p_from: from, p_to: to, p_by: by }));
var loadCompanyClass = (slow, normal) => cached(`cclass|${slow}|${normal}`, () => rpc("tr_company_class", { p_slow: slow, p_normal: normal }));
var loadExtra = (team) => cached(`extra|${team}`, () => rpc("tr_extra", { p_team: team }));
var loadTest = (team) => cached(`test|${team}`, () => rpc("tr_test", { p_team: team }));
var loadCost = (team, from, to, by, excl) => cached(`cost|${team}|${from}|${to}|${by}|${excl}`, () => rpc("tr_cost", { p_team: team, p_from: from, p_to: to, p_by: by, p_excl: excl }));
var previousRange = (from, to) => {
  const n = daysBetween(from, to);
  return { from: addDays2(from, -n), to: addDays2(from, -1) };
};
var spuOf2 = (sku) => sku.split("-")[0].toUpperCase();
var chunks2 = (a, n = 100) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
async function loadTeamOrdersRaw(teamName) {
  const db = supabaseOrders();
  const empty = { rows: [], ordered: 0, received: 0, remaining: 0, overduePos: 0, qcPending: 0 };
  const { data: team } = await db.from("teams").select("id").eq("name", teamName).maybeSingle();
  if (!team) return empty;
  const { data: reqs } = await db.from("stock_order_requests").select("id, status, created_at").eq("team_id", team.id).neq("status", "cancelled");
  const reqById = new Map((reqs ?? []).map((r) => [r.id, r]));
  if (!reqById.size) return empty;
  const items = (await Promise.all(chunks2([...reqById.keys()]).map((ids) => db.from("stock_order_request_items").select("request_id, sku, qty, qty_remaining, gathered_into_po_id").in("request_id", ids).then((r) => r.data ?? [])))).flat();
  const poIds = [...new Set(items.map((i) => i.gathered_into_po_id).filter((x) => !!x))];
  const pos = poIds.length ? (await db.from("purchase_orders").select("id, no, date, eta").in("id", poIds)).data ?? [] : [];
  const poById = new Map(pos.map((p) => [p.id, p]));
  const recs = poIds.length ? (await db.from("po_receipts").select("id, po_id, status").in("po_id", poIds).eq("status", "draft")).data ?? [] : [];
  const recPo = new Map(recs.map((r) => [r.id, r.po_id]));
  const rItems = recs.length ? (await db.from("po_receipt_items").select("receipt_id, sku, received_qty").in("receipt_id", [...recPo.keys()])).data ?? [] : [];
  const qc = /* @__PURE__ */ new Map();
  for (const r of rItems) {
    const k = `${recPo.get(r.receipt_id)}|${r.sku}`;
    qc.set(k, (qc.get(k) ?? 0) + Number(r.received_qty ?? 0));
  }
  const today = todayVN();
  const rows = items.filter((i) => !(reqById.get(i.request_id)?.status === "rejected" && Number(i.qty_remaining) > 0)).map((i) => {
    const po = i.gathered_into_po_id ? poById.get(i.gathered_into_po_id) : void 0;
    const qty = Number(i.qty), remaining = Number(i.qty_remaining);
    const eta = po?.eta ?? null;
    return {
      createdAt: String(reqById.get(i.request_id)?.created_at ?? "").slice(0, 10),
      sku: String(i.sku),
      qty,
      remaining,
      received: qty - remaining,
      poNo: po?.no ?? null,
      poDate: po?.date ?? null,
      eta,
      qc: remaining > 0 && po ? Math.min(qc.get(`${po.id}|${i.sku}`) ?? 0, remaining) : 0,
      overdueDays: remaining > 0 && eta && eta < today ? daysBetween(eta, today) - 1 : 0
    };
  }).sort((a, b) => (b.remaining > 0 ? 1 : 0) - (a.remaining > 0 ? 1 : 0) || b.createdAt.localeCompare(a.createdAt));
  const overdue = new Set(rows.filter((r) => r.overdueDays > 0 && r.poNo).map((r) => r.poNo));
  return {
    rows,
    ordered: rows.reduce((n, r) => n + r.qty, 0),
    received: rows.reduce((n, r) => n + r.received, 0),
    remaining: rows.reduce((n, r) => n + r.remaining, 0),
    overduePos: overdue.size,
    qcPending: rows.reduce((n, r) => n + r.qc, 0)
  };
}
var loadTeamOrders = (teamName) => cached(`qldh-orders|${teamName}`, () => loadTeamOrdersRaw(teamName));
async function loadPoRaw() {
  const db = supabaseOrders();
  const { data: pos } = await db.from("purchase_orders").select("id, no, eta, status, supplier_name").in("status", ["ordered", "partial"]);
  const poList = pos ?? [];
  if (!poList.length) return { cov: {}, lines: [] };
  const ids = poList.map((p) => p.id);
  const items = (await Promise.all(chunks2(ids, 40).map((c) => fetchAll((a, b) => db.from("po_items").select("po_id, sku, qty").in("po_id", c).order("id").range(a, b))))).flat();
  const recs = (await Promise.all(chunks2(ids, 40).map((c) => db.from("po_receipts").select("id, po_id").in("po_id", c).then((r) => r.data ?? [])))).flat();
  const recPo = new Map(recs.map((r) => [r.id, r.po_id]));
  const rItems = (await Promise.all(chunks2([...recPo.keys()], 40).map((c) => fetchAll((a, b) => db.from("po_receipt_items").select("receipt_id, sku, received_qty").in("receipt_id", c).order("id").range(a, b))))).flat();
  const per = /* @__PURE__ */ new Map();
  for (const i of items) {
    const k = `${i.po_id}|${spuOf2(i.sku)}`;
    const o2 = per.get(k) ?? { qty: 0, got: 0 };
    o2.qty += Number(i.qty);
    per.set(k, o2);
  }
  for (const r of rItems) {
    const k = `${recPo.get(r.receipt_id)}|${spuOf2(r.sku)}`;
    const o2 = per.get(k);
    if (o2) o2.got += Number(r.received_qty ?? 0);
  }
  const poById = new Map(poList.map((p) => [p.id, p]));
  const today = todayVN(), out = {}, lines = [];
  for (const [k, v] of per) {
    const [poId, code] = k.split("|"), left = Math.max(v.qty - v.got, 0);
    if (!left) continue;
    const eta = poById.get(poId)?.eta || null;
    lines.push({ code, po: String(poById.get(poId)?.no ?? ""), eta, left, sup: String(poById.get(poId)?.supplier_name ?? "") });
    const o2 = out[code] ?? { pending: 0, pos: 0, nextEta: null, overdue: false };
    o2.pending += left;
    o2.pos += 1;
    if (eta && (!o2.nextEta || eta < o2.nextEta)) o2.nextEta = eta;
    if (eta && eta < today) o2.overdue = true;
    out[code] = o2;
  }
  return { cov: out, lines };
}
var loadPo = () => cached("qldh-po", loadPoRaw);

// src/lib/team-push-types.ts
var UNASSIGNED = "Ch\u01B0a g\xE1n team";

// src/lib/team-push.ts
var rpcCached = (from, to) => unstable_cache(async () => {
  const { data, error } = await sb.sales().rpc("tr_push", { p_from: from, p_to: to });
  if (error) throw error;
  return data;
}, ["team-push", "v1", from, to], { tags: [TAG.spuData], revalidate: 21600 })();
var verdictOf = (videos, sold) => videos === 0 ? sold > 0 ? "sold_no_video" : "idle" : sold >= videos ? "pushing" : "weak";
async function loadPush(from, to, rules) {
  const raw = await rpcCached(from, to);
  const active = /* @__PURE__ */ new Set();
  for (const r of raw.spus) for (const [t, v] of r[6]) if (t && v > 0 && t !== "ADS") active.add(t);
  const teams = [...active].sort((a, b) => a.localeCompare(b, "vi"));
  const rows = raw.spus.map(([code, name, stock, incoming, age, sold30, tm]) => {
    const cells = tm.map(([t, v, w, s]) => ({ team: t || UNASSIGNED, videos: v, views: Number(w), sold: s, verdict: verdictOf(v, s) }));
    for (const t of teams) if (!cells.some((c) => c.team === t)) cells.push({ team: t, videos: 0, views: 0, sold: 0, verdict: "idle" });
    const real = cells.filter((c) => active.has(c.team));
    const pushing = real.filter((c) => c.videos > 0).map((c) => c.team);
    const idle = real.filter((c) => c.videos === 0).map((c) => c.team);
    const fl = saleFlags(stock, sold30, rules);
    const cls = fl.bad ? "bad" : fl.hot ? "hot" : fl.normal ? "normal" : "slow";
    const teamVideos = real.reduce((n, c) => n + c.videos, 0);
    const videos = cells.reduce((n, c) => n + c.videos, 0), views = cells.reduce((n, c) => n + c.views, 0), sold = cells.reduce((n, c) => n + c.sold, 0);
    let group, priority, why;
    if (cls === "bad") {
      group = "dead";
      priority = stock >= 30 || (age ?? 0) >= 90 ? "high" : "mid";
      why = `T\u1ED3n x\u1EA5u: c\xF2n ${stock}, kh\xF4ng b\xE1n \u0111\u01B0\u1EE3c trong 30 ng\xE0y${age ? `, t\u1ED3n ${age} ng\xE0y` : ""}`;
    } else if (teamVideos === 0) {
      group = "unpushed";
      priority = stock >= 50 ? "high" : "mid";
      why = cls === "slow" ? "C\xF3 t\u1ED3n, b\xE1n ch\u1EADm v\xE0 ch\u01B0a team n\xE0o \u0111\u0103ng video" : "C\xF3 t\u1ED3n nh\u01B0ng ch\u01B0a team n\xE0o \u0111\u0103ng video trong k\u1EF3";
    } else if (cls === "slow") {
      group = "ineffective";
      priority = "mid";
      why = `\u0110\xE3 c\xF3 ${teamVideos} video nh\u01B0ng b\xE1n ch\u1EADm: xem l\u1EA1i n\u1ED9i dung, gi\xE1, m\u1EE9c ph\xF9 h\u1EE3p`;
    } else {
      group = "healthy";
      priority = "low";
      why = cls === "hot" ? "\u0110ang \u0111\u1EA9y v\xE0 b\xE1n t\u1ED1t: theo d\xF5i t\u1ED1c \u0111\u1ED9 ti\xEAu th\u1EE5, tr\xE1nh thi\u1EBFu h\xE0ng" : "\u0110ang \u0111\u1EA9y, b\xE1n \u1ED5n";
    }
    cells.sort((a, b) => b.videos - a.videos || b.sold - a.sold || a.team.localeCompare(b.team, "vi"));
    return { code, name, stock, incoming, age, sold30, cls, videos, views, sold, teamVideos, pushing, idle, teams: cells, group, priority, why };
  });
  const rank = { high: 0, mid: 1, low: 2 };
  rows.sort((a, b) => rank[a.priority] - rank[b.priority] || b.stock - a.stock || a.code.localeCompare(b.code));
  return { rows, teams, refreshedAt: raw.refreshed_at };
}
async function loadPushRequests(team) {
  const { data, error } = await sb.sales().rpc("tr_push_requests", { p_team: team });
  if (error) throw error;
  return data ?? [];
}

// src/lib/spu-alias.ts
var cached2 = unstable_cache(
  async () => fetchAll((a, b) => sb.sales().from("spu_aliases").select("old_code, new_code").order("old_code").range(a, b)),
  ["spu-aliases", "v1"],
  { tags: [TAG.spuData], revalidate: 21600 }
);
async function loadSpuAliases() {
  try {
    return new Map((await cached2()).map((r) => [r.old_code.toUpperCase(), r.new_code.toUpperCase()]));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
var canonOf = (aliases) => (code) => aliases.get(code.toUpperCase()) ?? code;

// src/lib/eval/rules.ts
function buildMetrics(raw) {
  return {
    ...raw,
    ctr: raw.views > 0 ? raw.clicks / raw.views * 100 : null,
    engagement_rate: raw.viewers > 0 ? (raw.reactions + raw.clicks) / raw.viewers * 100 : null,
    conversion: raw.viewers > 0 ? raw.qty_net / raw.viewers * 100 : null
  };
}
function checkRules(rules, m) {
  return rules.map((r) => {
    const actual = m[r.metric];
    const pass = actual !== null && (r.op === ">=" ? actual >= r.value : actual <= r.value);
    const progress = actual === null ? 0 : r.op === ">=" ? r.value > 0 ? Math.min(1, actual / r.value) : 1 : pass ? 1 : 0;
    return { metric: r.metric, op: r.op, target: r.value, actual, pass, progress };
  });
}
var rulesPass = (checks, match) => checks.length > 0 && (match === "all" ? checks.every((c) => c.pass) : checks.some((c) => c.pass));
function decideAuto(salesPass, trafficPass, windowOver) {
  if (salesPass) return "win";
  if (trafficPass) return "win_traffic";
  return windowOver ? "fail" : "testing";
}

// src/lib/team-win.ts
var DAY3 = 864e5;
var vnDate = (iso) => VN_DAY_FMT.format(new Date(iso));
var daysBetweenIso = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY3);
async function load(team, teamId, codes, from, to) {
  if (!codes.length) return {};
  const [{ data: chans }, { data: setting }, { data: kpis }, salesRes] = await Promise.all([
    sb.social().from("channels").select("id").eq("team_id", teamId),
    sb.core().from("settings").select("value").eq("key", "evaluation").maybeSingle(),
    sb.rnd().from("kpi_templates").select("goal_code, rules, match, min_views").eq("is_default", true).in("goal_code", ["sales", "traffic"]),
    sb.sales().rpc("tr_code_sales", { p_team: team, p_codes: codes })
  ]);
  if (salesRes.error) throw salesRes.error;
  const salesKpi = kpis?.find((k) => k.goal_code === "sales"), trafficKpi = kpis?.find((k) => k.goal_code === "traffic");
  const channelIds = (chans ?? []).map((c) => c.id);
  if (!salesKpi || !trafficKpi || !channelIds.length) return {};
  const N = Math.max(1, Number(setting?.value?.window_days ?? 14));
  const posts = [];
  for (let i = 0; i < channelIds.length; i += 100) {
    posts.push(...await fetchAll((a, b) => sb.social().from("posts").select("channel_id, published_at, kind, product_codes, views, viewers, reactions, clicks").in("channel_id", channelIds.slice(i, i + 100)).overlaps("product_codes", codes).order("published_at").order("id").range(a, b)));
  }
  const byCode = /* @__PURE__ */ new Map();
  for (const p of posts) for (const c of p.product_codes) if (codes.includes(c)) byCode.set(c, [...byCode.get(c) ?? [], { ...p, d: vnDate(p.published_at) }]);
  const sales = /* @__PURE__ */ new Map();
  for (const [code, od, q] of salesRes.data) {
    const m = sales.get(code) ?? /* @__PURE__ */ new Map();
    m.set(od, q);
    sales.set(code, m);
  }
  const sell = (await loadSpuRules()).win.traffic;
  const { data: stRows } = await sb.rnd().from("products").select("code, stage").in("code", codes);
  const stageOf = new Map((stRows ?? []).map((r) => [r.code, r.stage ?? null]));
  const today = todayVN(), out = {};
  const span = daysBetweenIso(from, to);
  for (const [code, ps] of byCode) {
    const st = stageOf.get(code), isTest = isTestCode(code) || !!st && st !== "p6";
    const firstVideo = ps.map((p) => p.d).sort()[0], sm = sales.get(code) ?? /* @__PURE__ */ new Map();
    let salesWin = false, trafficWin = false, bestQty = 0, bestViews = 0;
    const metricsAt = (ws, len) => {
      const we = addDays2(ws, len - 1) > to ? to : addDays2(ws, len - 1);
      const inWin = ps.filter((p) => p.d >= ws && p.d <= we);
      let qty = 0;
      for (const [od, q] of sm) if (od >= ws && od <= we) qty += q;
      const t = inWin.reduce((n, p) => ({ views: n.views + Number(p.views), viewers: n.viewers + Number(p.viewers), reactions: n.reactions + Number(p.reactions), clicks: n.clicks + Number(p.clicks) }), { views: 0, viewers: 0, reactions: 0, clicks: 0 });
      return { t, qty, m: buildMetrics({ ...t, qty_net: qty, posts: inWin.length, videos: inWin.filter((p) => p.kind === "video" || p.kind === "reel").length }) };
    };
    const trafficLen = isTest ? N : sell.days;
    for (let k = 0; k <= span; k++) {
      const ws = addDays2(from, k);
      const a = metricsAt(ws, N), b = trafficLen === N ? a : metricsAt(ws, trafficLen);
      if (rulesPass(checkRules(salesKpi.rules, a.m), salesKpi.match) && a.t.views >= salesKpi.min_views) salesWin = true;
      if (isTest ? rulesPass(checkRules(trafficKpi.rules, b.m), trafficKpi.match) : b.t.views >= sell.views) trafficWin = true;
      bestQty = Math.max(bestQty, a.qty);
      bestViews = Math.max(bestViews, b.t.views);
    }
    out[code] = { result: decideAuto(salesWin, trafficWin, daysBetweenIso(firstVideo, today) >= trafficLen), qty: bestQty, views: bestViews };
  }
  return out;
}
var loadTeamWin = (team, teamId, codes, from, to) => unstable_cache(() => load(team, teamId, codes, from, to), ["team-win", "v2", team, teamId, from, to, [...codes].sort().join(",")], { tags: [TAG.spuData], revalidate: 21600 })();

// src/lib/qlhn-page.ts
async function buildSpuOrdByCode(lines) {
  const canonSpu = canonOf(await loadSpuAliases());
  const ordMap = /* @__PURE__ */ new Map();
  for (const l of lines) {
    const k = canonSpu(l[2]), g = ordMap.get(k) ?? ordMap.set(k, { sold: /* @__PURE__ */ new Map(), done: /* @__PURE__ */ new Map(), moved: /* @__PURE__ */ new Map(), short: /* @__PURE__ */ new Map() }).get(k);
    const part = l[6] === "d" ? g.done : "plgwr".includes(l[6]) ? g.moved : g.short;
    for (const m of [g.sold, part]) m.set(l[1], (m.get(l[1]) ?? 0) + l[5]);
  }
  const arr = (m) => [...m ?? []];
  const out = {};
  for (const [code, g] of ordMap) {
    out[code] = { sold: arr(g.sold), done: arr(g.done), moved: arr(g.moved), short: arr(g.short) };
  }
  return out;
}
var one2 = (sp, k) => sp[k] ?? "";
function isStmtTimeout(e) {
  const m = e && typeof e === "object" && "message" in e ? String(e.message) : String(e);
  return /57014|statement timeout|canceling statement/i.test(m);
}
async function resolveTeam(user, sp) {
  const isAdmin = user.role === "admin";
  const f = parseFilters(typeof sp.range === "string" && sp.range ? sp : { ...sp, range: "this_month" });
  const teams = (await getTeams(true)).filter((t) => isAdmin || t.id === user.team_id);
  const team = teams.find((t) => t.id === f.teams[0]) ?? teams.find((t) => t.name === "H\u1ED3ng Ng\u1ECDc") ?? teams[0];
  return { isAdmin, f, teams, team };
}
async function localQlhnLines(user, sp) {
  const { team, f } = await resolveTeam(user, sp);
  if (!team) return [];
  return loadOrderList(team.name, f.from, f.to);
}
async function localQlhnLinesView(user, sp) {
  const { team, f } = await resolveTeam(user, sp);
  if (!team) return { rows: [], staff: {}, exportName: "DS-don-hang" };
  const rows = await loadOrderList(team.name, f.from, f.to);
  const staff = await loadOrderStaff(team.name, f.from, f.to, rows.map((l) => l[1])).catch(() => ({}));
  return { rows, staff, exportName: `DS-don-hang_${team.name}_${f.from}_${f.to}` };
}
async function localQlhnPage(user, sp) {
  try {
    return await localQlhnPageOnce(user, sp);
  } catch (e) {
    if (!isStmtTimeout(e)) throw e;
    return localQlhnPageOnce(user, sp);
  }
}
async function localQlhnPageOnce(user, sp) {
  const { isAdmin, f, teams, team } = await resolveTeam(user, sp);
  if (!team) return { empty: true };
  const showCost = canSeeProfit(user), excl = one2(sp, "loai") === "1";
  const days = daysBetween(f.from, f.to);
  const prev = previousRange(f.from, f.to);
  const pm = prev;
  const qldhP = Promise.all([loadTeamOrders(team.name), loadPo()]).then(([orders, po]) => ({ orders, cov: po.cov, lines: po.lines })).catch(() => null);
  try {
    const rulesP = loadSpuRules();
    const mediaP = loadMedia(team.name, f.from, f.to);
    const teamWinP = mediaP.then((m) => loadTeamWin(team.name, team.id, m.win_list.map((r) => r[0]), f.from, f.to).catch(() => null));
    const pushP = rulesP.then((r) => loadPush(f.from, f.to, r).catch(() => null));
    const reqsP = loadPushRequests(isAdmin ? null : team.name).catch(() => null);
    const linesP = loadOrderList(team.name, f.from, f.to);
    const [orders, prevOrders, current, mix, spu, test, extra, media, top, lines, spuRows, rules, company, cost, rev, prevMix, prevRev] = await Promise.all([
      loadOrders(team.name, f.from, f.to),
      loadOrders(team.name, prev.from, prev.to),
      loadCurrent(team.name, f.from),
      loadMix(team.name, f.from, f.to),
      loadSpu(team.name, f.from, f.to),
      loadTest(team.name),
      loadExtra(team.name),
      mediaP,
      loadTop(team.name, f.from, f.to),
      linesP,
      loadSpuList(team.name, f.from, f.to),
      rulesP,
      rulesP.then((r) => loadCompanyClass(r.sales.slowBelow, r.sales.normalBelow)),
      showCost ? Promise.all([loadCost(team.name, f.from, f.to, "delivery", excl), loadCost(team.name, f.from, f.to, "order", excl)]).catch((e) => {
        if (isStmtTimeout(e)) return null;
        throw e;
      }) : Promise.resolve(null),
      showCost ? loadRevMix(team.name, f.from, f.to, "order").catch(() => null) : Promise.resolve(null),
      loadMix(team.name, pm.from, pm.to).catch(() => null),
      showCost ? loadRevMix(team.name, pm.from, pm.to, "order").catch(() => null) : Promise.resolve(null)
    ]);
    if (spuRows.length && spuRows[0].length < 7) {
      return { missing: "H\xE0m tr_spu_list c\xF2n b\u1EA3n c\u0169. Ch\u1EC9 c\u1EA7n ch\u1EA1y l\u1EA1i file 071_team_report_lists.sql (m\u1ED9t file n\xE0y) trong Supabase SQL Editor r\u1ED3i t\u1EA3i l\u1EA1i trang; kh\xF4ng ch\u1EA1y l\u1EA1i 067." };
    }
    const [qldh, pushData, pushReqs, teamWin, spuOrdByCode] = await Promise.all([
      qldhP,
      pushP,
      reqsP,
      teamWinP,
      buildSpuOrdByCode(lines)
    ]);
    return {
      empty: false,
      isAdmin,
      showCost,
      excl,
      filters: f,
      teams: teams.map((t) => ({ id: t.id, name: t.name })),
      team: { id: team.id, name: team.name },
      days,
      prev,
      today: todayVN(),
      orders,
      prevOrders,
      current,
      mix,
      spu,
      test,
      extra,
      media,
      top,
      lines,
      spuRows,
      spuOrdByCode,
      rules,
      company,
      cost,
      rev,
      prevMix,
      prevRev,
      qldh,
      pushData,
      pushReqs,
      teamWin
    };
  } catch (e) {
    if (e instanceof MigrationMissing) return { missing: e.message };
    throw e;
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localQlhnLines,
  localQlhnLinesView,
  localQlhnPage
});
//# sourceMappingURL=qlhn-bundle.cjs.map
