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

// packages/ncptsp-core/entries/kpi.handlers.ts
var kpi_handlers_exports = {};
__export(kpi_handlers_exports, {
  localKpiPage: () => localKpiPage
});
module.exports = __toCommonJS(kpi_handlers_exports);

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

// src/lib/vn-date.ts
var VN_DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

// src/lib/data-freshness.ts
var DAY = 864e5;
var vnDay = (iso) => VN_DAY_FMT.format(new Date(iso));
var SPEC = {
  stock: { label: "T\u1ED3n kho", cadence: "M\u1ED7i ng\xE0y", warnAfterDays: 2, why: "S\u1ED1 t\u1ED3n, h\xE0ng \u0111ang v\u1EC1 v\xE0 c\xE1c c\u1EDD T\u1ED3n x\u1EA5u / B\xE1n ch\u1EADm / H\u1EBFt h\xE0ng \u0111\u1EC1u d\u1EF1a tr\xEAn file n\xE0y." },
  orders: { label: "\u0110\u01A1n h\xE0ng (s\u1ED1 b\xE1n)", cadence: "M\u1ED7i ng\xE0y", warnAfterDays: 2, why: "S\u1ED1 b\xE1n 30 ng\xE0y, ph\xE2n lo\u1EA1i B\xE1n ch\u1EA1y / th\u01B0\u1EDDng / ch\u1EADm v\xE0 m\u1ECDi b\xE1o c\xE1o s\u1ED1 b\xE1n d\u1EF1a tr\xEAn file n\xE0y; ng\xE0y sau l\u1EA7n nh\u1EADp cu\u1ED1i thi\u1EBFu s\u1ED1." },
  receipts: { label: "\u0110\u01A1n nh\u1EADp h\xE0ng", cadence: "M\u1ED7i tu\u1EA7n (v\xE0 sau \u0111\u1EE3t h\xE0ng v\u1EC1 l\u1EDBn)", warnAfterDays: 7, why: "T\xEDnh th\u1EDDi gian t\u1ED3n theo l\xF4 nh\u1EADp. Nh\u1EADp tr\u1EC5 th\xEC h\xE0ng m\u1EDBi v\u1EC1 ch\u01B0a c\xF3 l\xF4 v\xE0 b\u1ECB t\xEDnh l\xE0 t\u1ED3n c\u0169." },
  videos: { label: "Video t\u1EEB API", cadence: "M\u1ED7i ng\xE0y (t\u1EF1 \u0111\u1ED9ng)", warnAfterDays: 2, why: "Video \u0111\u0103ng m\u1EDBi, l\u01B0\u1EE3t xem v\xE0 video c\u0169 b\u1ED7ng n\u1ED5i l\u1EA5y t\u1EEB API th\u1ED1ng k\xEA video; n\xFAt \u0110\u1ED3ng b\u1ED9 ngay \u1EDF C\xE0i \u0111\u1EB7t." },
  images: { label: "\u1EA2nh & t\xEAn s\u1EA3n ph\u1EA9m", cadence: "M\u1ED7i th\xE1ng, ho\u1EB7c khi ra m\u1EABu / m\xE3 m\u1EDBi", warnAfterDays: 30, why: "\u1EA2nh, t\xEAn chu\u1EA9n v\xE0 vi\u1EC7c t\xE1ch SPU tr\xF9ng m\xE3 ch\u1EC9 \u0111\u1ED5i khi c\xF3 s\u1EA3n ph\u1EA9m m\u1EDBi." }
};
async function latest(table, col, extra) {
  try {
    const { data, error } = await sb.sales().from(table).select(extra ? `${col}, ${extra}` : col).order(col, { ascending: false }).limit(1);
    if (error) throw error;
    const row = data?.[0] ?? null;
    return { at: row?.[col] ?? null, to: extra ? row?.[extra] ?? null : null };
  } catch {
    return { at: null, to: null };
  }
}
async function lastVideoRun() {
  try {
    const { data, error } = await sb.core().from("sync_runs").select("finished_at, message").eq("job", "videos_api").eq("status", "success").order("finished_at", { ascending: false }).limit(1);
    if (error) throw error;
    return { at: data?.[0]?.finished_at ?? null, to: null, message: data?.[0]?.message ?? null };
  } catch {
    return { at: null, to: null, message: null };
  }
}
async function loadFreshness() {
  const [stock, orders, receipts, images, videos] = await Promise.all([
    latest("inventory_imports", "created_at"),
    latest("sales_imports", "created_at", "date_to"),
    latest("receipt_imports", "created_at", "date_to"),
    latest("spu_images", "updated_at"),
    lastVideoRun()
  ]);
  const today = vnDay((/* @__PURE__ */ new Date()).toISOString());
  const make = (key, v) => {
    const ageDays = v.at ? Math.round((Date.parse(today) - Date.parse(vnDay(v.at))) / DAY) : null;
    const s = SPEC[key];
    return { key, ...s, lastAt: v.at, coverTo: v.to, ageDays, status: ageDays === null ? "never" : ageDays >= s.warnAfterDays ? "warn" : "ok" };
  };
  return { stock: make("stock", stock), orders: make("orders", orders), receipts: make("receipts", receipts), images: make("images", images), videos: make("videos", videos), videoMessage: videos.message };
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
var DAY2 = 864e5;
var isMissingFunction = (e) => {
  const x = e;
  return !!x && (x.code === "42883" || x.code === "PGRST202" || /could not find the function/i.test(x.message ?? ""));
};
function spans(from, to, maxDays) {
  const out = [];
  for (let a = from; a < to; a += maxDays * DAY2) out.push([a, Math.min(to, a + maxDays * DAY2)]);
  return out;
}
async function splitOnTimeout(from, to, depth, run) {
  try {
    return await run(from, to);
  } catch (e) {
    if (depth <= 0 || !isTimeout(e) || to - from <= DAY2) throw e;
    const mid = from + Math.floor((to - from) / 2);
    const a = await splitOnTimeout(from, mid, depth - 1, run);
    return a.concat(await splitOnTimeout(mid, to, depth - 1, run));
  }
}

// src/lib/daily-sales.ts
var DAY3 = 864e5;
var JOB_POOL = 4;
var vnDay2 = (iso) => VN_DAY_FMT.format(new Date(iso));
var addDays = (d, n) => new Date(Date.parse(d) + n * DAY3).toISOString().slice(0, 10);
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
    if (a && b) win = { from: vnDay2(a), to: vnDay2(b) };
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
      for (const l of rows) out.push({ code: l.code, date: vnDay2(l.ordered_at), source: l.source, tags: l.tags ?? null, status: l.status, qty: Number(l.qty ?? 0), revenue: Number(l.price ?? 0) * Number(l.qty ?? 0) });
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
  const today = vnDay2((/* @__PURE__ */ new Date()).toISOString());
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

// src/lib/commercial-math.ts
var DEFAULT_COMMERCIAL_RULES = {
  opsRatePct: 10,
  minMarginPct: 30,
  maxBreakEvenDays: 60,
  maxReturnPct: 15,
  safetyDays: 15,
  defaultLeadDays: 30,
  minDataDays: 7,
  minDataQty: 10
};

// src/lib/commercial-eval.ts
var COMMERCIAL_RULES_KEY = "commercial_rules";
var num = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
function mergeCommercialRules(saved) {
  const s = saved ?? {}, d = DEFAULT_COMMERCIAL_RULES;
  return {
    opsRatePct: Math.min(100, num(s.opsRatePct, d.opsRatePct)),
    minMarginPct: Math.min(100, num(s.minMarginPct, d.minMarginPct)),
    maxBreakEvenDays: num(s.maxBreakEvenDays, d.maxBreakEvenDays, 1),
    maxReturnPct: Math.min(100, num(s.maxReturnPct, d.maxReturnPct)),
    safetyDays: num(s.safetyDays, d.safetyDays),
    defaultLeadDays: num(s.defaultLeadDays, d.defaultLeadDays),
    minDataDays: num(s.minDataDays, d.minDataDays),
    minDataQty: num(s.minDataQty, d.minDataQty)
  };
}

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

// src/lib/spu-rules.ts
var SPU_RULES_KEY = "spu_rules";
var num2 = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
function salesRules(v) {
  const d = DEFAULT_SPU_RULES.sales;
  const slowBelow = Math.max(1, Math.round(num2(v?.slowBelow, d.slowBelow)));
  const normalBelow = Math.round(num2(v?.normalBelow, d.normalBelow));
  return normalBelow > slowBelow ? { slowBelow, normalBelow } : d;
}
function winRules(v) {
  const d = DEFAULT_SPU_RULES.win;
  const t = v?.traffic ?? {}, o2 = v?.order ?? {};
  const int = (x, def, min, max = 1e9) => Math.min(max, Math.max(min, Math.round(num2(x, def, min))));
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

// src/lib/kpi.ts
async function listTemplates(includeInactive = false) {
  let q = sb.rnd().from("kpi_templates").select("id, name, goal_code, line, campaign, rules, match, min_days, min_views, duration_days, is_default, is_active, updated_at").order("goal_code").order("is_default", { ascending: false }).order("name");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

// src/lib/kpi-page.ts
var KPI_TABS = [
  { id: "data", label: "D\u1EEF li\u1EC7u", desc: "Nh\u1EADp file, \u0111\u1ED3ng b\u1ED9 API, \u0111\u1ED9 m\u1EDBi" },
  { id: "win", label: "Quy t\u1EAFc Win", desc: "\u0110i\u1EC1u ki\u1EC7n ch\u1EA5m Win m\xE3 test v\xE0 SPU" },
  { id: "classify", label: "Ph\xE2n lo\u1EA1i & \u0111\xE1nh gi\xE1", desc: "B\xE1n ch\u1EA1y / ch\u1EADm, th\u01B0\u01A1ng m\u1EA1i ho\xE1" },
  { id: "log", label: "Nh\u1EADt k\xFD", desc: "L\u1ECBch s\u1EED c\u1EADp nh\u1EADt d\u1EEF li\u1EC7u (ch\u1EC9 Qu\u1EA3n l\xFD)" }
];
var KPI_LOG_SIZE = 50;
var one = (sp, k) => sp[k] ?? "";
async function countInStockNoImage() {
  try {
    const [{ data: stock }, { data: imgs }, { data: cat }] = await Promise.all([
      sb.sales().from("inventory_stock").select("code").gt("stock", 0),
      sb.sales().from("spu_images").select("code").not("image_url", "is", null),
      sb.sales().from("catalog").select("code").not("image_url", "is", null)
    ]);
    const hasImg = /* @__PURE__ */ new Set([
      ...(imgs ?? []).map((r) => String(r.code).toUpperCase().split("-")[0]),
      ...(cat ?? []).map((r) => String(r.code).toUpperCase().split("-")[0])
    ]);
    const inStock = new Set((stock ?? []).map((r) => String(r.code).toUpperCase().split("-")[0]));
    let count = 0;
    for (const c of inStock) if (!hasImg.has(c)) count++;
    return count;
  } catch {
    return 0;
  }
}
async function loadKpiLog(kind, page) {
  let q = sb.core().from("system_logs").select("id, at, kind, ok, summary, detail, actor_name, source", { count: "exact" }).order("at", { ascending: false }).range((page - 1) * KPI_LOG_SIZE, page * KPI_LOG_SIZE - 1);
  if (kind) q = q.eq("kind", kind);
  const { data, count, error } = await q;
  if (error) {
    return { error: error.message, rows: [], count: 0, page, pages: 1, kind };
  }
  return {
    error: null,
    rows: data ?? [],
    count: count ?? 0,
    page,
    pages: Math.max(1, Math.ceil((count ?? 0) / KPI_LOG_SIZE)),
    kind
  };
}
async function localKpiPage(user, sp) {
  const isAdmin = user.role === "admin";
  const tabs = KPI_TABS.filter((x) => x.id !== "log" || isAdmin);
  const tab = tabs.some((x) => x.id === one(sp, "tab")) ? one(sp, "tab") : "data";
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
    countInStockNoImage()
  ]);
  const youtube = tab === "data" ? await (async () => {
    const [{ data: yt }, teams] = await Promise.all([
      sb.social().from("channels").select("id, name, followers_count, last_synced_at, team_id").eq("platform", "youtube").eq("is_active", true).order("name"),
      getTeams(true)
    ]);
    const teamName = new Map(teams.map((t) => [t.id, t.name]));
    return (yt ?? []).map((c) => ({
      id: String(c.id),
      name: String(c.name),
      followers: c.followers_count === null ? null : Number(c.followers_count),
      lastSyncedAt: c.last_synced_at ?? null,
      teamName: c.team_id ? teamName.get(c.team_id) ?? null : null
    }));
  })() : [];
  const splitMap = /* @__PURE__ */ new Map();
  for (const r of splitRows ?? []) splitMap.set(String(r.spu_code), (splitMap.get(String(r.spu_code)) ?? 0) + 1);
  const splits = [...splitMap].sort(([a], [b]) => a.localeCompare(b)).map(([newCode, skus]) => ({
    code: newCode.slice(0, -1),
    newCode,
    skus
  }));
  const evalCounts = {};
  for (const e of evals ?? []) evalCounts[e.result] = (evalCounts[e.result] ?? 0) + 1;
  const log = tab === "log" && isAdmin ? await loadKpiLog(logKind, logPage) : null;
  return {
    isAdmin,
    tab,
    templates,
    windowDays: Number(setting?.value?.window_days ?? 14),
    evalCounts,
    spuRules: mergeSpuRules(spuSetting?.value),
    spuCustom: !!spuSetting?.value,
    winCustom: !!spuSetting?.value?.win,
    commercialRules: mergeCommercialRules(comSetting?.value),
    commercialCustom: !!comSetting?.value,
    fresh,
    noImage,
    images: {
      count: imgStat.error ? null : imgStat.count ?? 0,
      updatedAt: imgStat.data?.[0]?.updated_at ?? null
    },
    splits,
    receipts: {
      count: recFirst.error ? null : recFirst.count ?? 0,
      from: recFirst.data?.[0]?.received_on ?? null,
      to: recLast.data?.[0]?.received_on ?? null
    },
    youtube,
    log
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localKpiPage
});
//# sourceMappingURL=kpi-bundle.cjs.map
