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

// packages/ncptsp-core/entries/team.handlers.ts
var team_handlers_exports = {};
__export(team_handlers_exports, {
  localTeamPage: () => localTeamPage
});
module.exports = __toCommonJS(team_handlers_exports);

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
async function loadDailySales(q) {
  if (q.fresh) return loadDailySalesDb(q);
  const norm = { ...q, codes: q.codes ? [...new Set(q.codes.map((c) => c.toUpperCase()))].sort() : void 0, channels: q.channels ? [...q.channels].sort() : void 0, pageIds: q.pageIds ? [...q.pageIds].sort() : void 0 };
  return salesCached(norm, vnDay((/* @__PURE__ */ new Date()).toISOString()));
}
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
var getAccounts = unstable_cache(async () => {
  const { data, error } = await sb.social().from("channels").select("id, name, platform, team_id").eq("is_active", true).order("created_at").order("id");
  if (error) throw error;
  return data.map((a, i) => ({ ...a, color: `var(--series-${i % 8 + 1})` }));
}, ["accounts"], { tags: [TAG.channels], revalidate: 3600 });
var OVERVIEW_METRICS = {
  views: "L\u01B0\u1EE3t xem",
  viewers: "Ng\u01B0\u1EDDi xem",
  new_follows: "Theo d\xF5i m\u1EDBi",
  engagements: "T\u01B0\u01A1ng t\xE1c",
  video_views: "L\u01B0\u1EE3t xem video"
};
async function getDailyMetrics(channelIds, from, to) {
  const rows = await fetchAll((a, b) => sb.social().from("channel_daily").select("channel_id, date, views, viewers, new_follows, engagements, video_views").in("channel_id", channelIds).gte("date", from).lte("date", to).order("date").order("channel_id").range(a, b));
  return rows.flatMap((r) => Object.keys(OVERVIEW_METRICS).map((m) => ({ account_id: r.channel_id, metric: m, date: r.date, value: Number(r[m]) })));
}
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
var normalizeRole = (r) => r === "saobien" ? "rnd" : r;

// packages/ncptsp-core/shim/session-worker.ts
var mutUserAls = new import_node_async_hooks.AsyncLocalStorage();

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

// src/lib/team-stats.ts
async function postViewsWhereNoDaily(channelIds, from, to) {
  const have = await fetchAll((a, b) => sb.social().from("channel_daily").select("channel_id").in("channel_id", channelIds).gte("date", from).lte("date", to).order("channel_id").range(a, b));
  const hasDaily = new Set(have.map((r) => r.channel_id));
  const rest = channelIds.filter((id) => !hasDaily.has(id));
  if (!rest.length) return 0;
  const posts = await fetchAll((a, b) => sb.social().from("posts").select("views").in("channel_id", rest).neq("product_codes", "{}").in("kind", ["video", "reel"]).gte("published_at", `${from}T00:00:00+07:00`).lte("published_at", `${to}T23:59:59+07:00`).order("id").range(a, b));
  return posts.reduce((n, r) => n + Number(r.views ?? 0), 0);
}
async function views(channelIds, from, to) {
  if (!channelIds.length) return 0;
  try {
    const { data, error } = await sb.social().rpc("team_views", { p_channel_ids: channelIds, p_from: from, p_to: to });
    const daily = !error ? Number(data ?? 0) : (await getDailyMetrics(channelIds, from, to)).filter((r) => r.metric === "views").reduce((t, r) => t + r.value, 0);
    return daily + await postViewsWhereNoDaily(channelIds, from, to);
  } catch {
    return null;
  }
}
async function sold(allIds, from, to) {
  try {
    const { data, error } = await sb.sales().rpc("team_sold", { p_page_ids: allIds, p_from: from, p_to: to });
    if (!error) return Number(data ?? 0);
    return (await loadDailySales({ from, to, pageIds: allIds })).reduce((t, r) => t + r.qty_sold - r.qty_returned, 0);
  } catch {
    return null;
  }
}
var teamStats = unstable_cache(
  async (channelIds, allIds, from, to) => {
    const [v, s] = await Promise.all([views(channelIds, from, to), sold(allIds, from, to)]);
    return { views: v, sold: s };
  },
  ["team-stats"],
  { tags: [TAG.channels, TAG.spuData], revalidate: 21600 }
);

// src/lib/team-page.ts
var TEAM_FREE = "free";
var one = (sp, k) => sp[k] || null;
var shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
async function localTeamPage(user, sp) {
  const isAdmin = user.role === "admin";
  const [{ data: chRaw }, { data: teamsRaw }, { data: memRaw }] = await Promise.all([
    (async () => {
      const q = (cols) => sb.social().from("channels").select(cols).eq("is_active", true).order("platform").order("name");
      const r = await q("id, name, platform, team_id, username, is_rnd");
      return r.error?.code === "42703" ? await q("id, name, platform, team_id, username") : r;
    })(),
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name"),
    (() => {
      const q = sb.core().from("profiles").select("id, full_name, role, team_id, is_team_lead").eq("is_active", true).order("full_name");
      return isAdmin ? q : user.team_id ? q.eq("team_id", user.team_id) : Promise.resolve({ data: [] });
    })()
  ]);
  const adminTeams = isAdmin ? await getTeams() : [];
  const adminUsers = isAdmin ? ((await sb.core().from("profiles").select("id, email, full_name, role, is_active, team_id, is_team_lead").order("full_name")).data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    role: normalizeRole(u.role),
    is_active: !!u.is_active,
    team_id: u.team_id ?? null,
    is_team_lead: !!u.is_team_lead
  })) : [];
  const all = chRaw ?? [];
  const teams = teamsRaw ?? [];
  const members = (memRaw ?? []).map((m) => ({ ...m, role: normalizeRole(m.role) }));
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const isTag = (c) => c.id.startsWith(TT_NAME_PREFIX);
  const channels = all.filter((c) => !isTag(c));
  const tags = all.filter((c) => isTag(c) && c.team_id).map((c) => ({
    id: c.id,
    name: c.name,
    platform: c.platform,
    raw: c.username ?? null,
    teamId: c.team_id,
    teamName: teamName.get(c.team_id) ?? "\u2014"
  }));
  const freeCount = channels.filter((c) => !c.team_id).length;
  const wanted = one(sp, "t");
  const sel = isAdmin ? wanted === TEAM_FREE ? TEAM_FREE : teams.some((t) => t.id === wanted) ? wanted : user.team_id && teamName.has(user.team_id) ? user.team_id : teams[0]?.id ?? null : user.team_id;
  const isFree = sel === TEAM_FREE;
  const team = sel && !isFree ? { id: sel, name: teamName.get(sel) ?? "\u2014" } : null;
  const canPick = isAdmin || user.is_team_lead && !!user.team_id && user.team_id === team?.id;
  const tab = ["pages", "members", "tags", "connect"].find((t) => t === one(sp, "tab") && (t !== "connect" || canPick)) ?? "pages";
  const teamMembers = team ? members.filter((m) => m.team_id === team.id) : [];
  const teamCh = team ? channels.filter((c) => c.team_id === team.id) : [];
  const teamTags = team ? tags.filter((t) => t.teamId === team.id) : [];
  const stats = team && (teamCh.length || teamTags.length) ? await (() => {
    const to = todayVN(), from = shift(to, -29);
    const chIds = teamCh.map((c) => c.id).sort();
    return teamStats(chIds, [...chIds, ...teamTags.map((t) => t.id)].sort(), from, to);
  })() : { views: null, sold: null };
  const rail = teams.map((t) => ({
    id: t.id,
    name: t.name,
    members: members.filter((m) => m.team_id === t.id).length,
    lead: members.find((m) => m.team_id === t.id && m.is_team_lead)?.full_name ?? null,
    pages: channels.filter((c) => c.team_id === t.id).length,
    tags: tags.filter((x) => x.teamId === t.id).length
  }));
  return {
    isAdmin,
    canPick,
    isFree,
    tab,
    sel,
    team,
    teams,
    channels,
    tags,
    members,
    teamMembers,
    teamCh,
    teamTags,
    rail,
    freeCount,
    stats,
    adminTeams,
    adminUsers
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localTeamPage
});
//# sourceMappingURL=team-bundle.cjs.map
