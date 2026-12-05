"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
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

// packages/ncptsp-core/shim/server-only.ts
var init_server_only = __esm({
  "packages/ncptsp-core/shim/server-only.ts"() {
    "use strict";
  }
});

// src/lib/paging.ts
async function withRetry(run) {
  let res = await run();
  for (let n = 1; n <= 3 && res.error && isTimeout(res.error); n++) {
    await new Promise((r) => setTimeout(r, 1500 * n));
    res = await run();
  }
  return res;
}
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
var PAGE_SIZE, PARALLEL, isTimeout, PAGE;
var init_paging = __esm({
  "src/lib/paging.ts"() {
    "use strict";
    PAGE_SIZE = 1e3;
    PARALLEL = 6;
    isTimeout = (e) => !!e && typeof e === "object" && (e.code === "57014" || /statement timeout/i.test(String(e.message ?? "")));
    PAGE = PAGE_SIZE;
  }
});

// src/lib/supabase/admin.ts
function supabaseAdmin() {
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next kh\xF4ng d\xF9ng SUPABASE_SECRET_KEY \u2014 g\u1ECDi nh\u1EA7m fallback");
  }
  admin ??= (0, import_supabase_js.createClient)(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false }
  });
  return admin;
}
var import_supabase_js, admin, schemaOf, sb;
var init_admin = __esm({
  "src/lib/supabase/admin.ts"() {
    "use strict";
    init_server_only();
    import_supabase_js = require("@supabase/supabase-js");
    init_paging();
    admin = null;
    schemaOf = (legacy) => process.env.DB_SCHEMA?.trim() || legacy;
    sb = {
      core: () => supabaseAdmin().schema(schemaOf("core")),
      social: () => supabaseAdmin().schema(schemaOf("social")),
      sales: () => supabaseAdmin().schema(schemaOf("sales")),
      rnd: () => supabaseAdmin().schema(schemaOf("rnd"))
    };
  }
});

// src/lib/kpi-constants.ts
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
var KPI_METRICS, KPI_OPS;
var init_kpi_constants = __esm({
  "src/lib/kpi-constants.ts"() {
    "use strict";
    KPI_METRICS = {
      views: { label: "L\u01B0\u1EE3t xem", unit: "", group: "traffic", hint: "T\u1ED5ng l\u01B0\u1EE3t xem c\xE1c b\xE0i g\u1EAFn m\xE3" },
      viewers: { label: "Ng\u01B0\u1EDDi xem", unit: "", group: "traffic", hint: "C\u1ED9ng d\u1ED3n ng\u01B0\u1EDDi xem c\xE1c b\xE0i" },
      reactions: { label: "C\u1EA3m x\xFAc", unit: "", group: "traffic", hint: "Like, love... tr\xEAn c\xE1c b\xE0i" },
      clicks: { label: "L\u01B0\u1EE3t nh\u1EA5p", unit: "", group: "traffic", hint: "Nh\u1EA5p v\xE0o b\xE0i/link" },
      engagement_rate: { label: "T\u1EC9 l\u1EC7 t\u01B0\u01A1ng t\xE1c", unit: "%", group: "traffic", hint: "(C\u1EA3m x\xFAc + l\u01B0\u1EE3t nh\u1EA5p) \xF7 ng\u01B0\u1EDDi xem" },
      ctr: { label: "CTR", unit: "%", group: "traffic", hint: "L\u01B0\u1EE3t nh\u1EA5p \xF7 l\u01B0\u1EE3t xem" },
      qty_net: { label: "SL b\xE1n thu\u1EA7n", unit: "", group: "sales", hint: "S\u1ED1 l\u01B0\u1EE3ng b\xE1n tr\u1EEB ho\xE0n, theo ph\u1EA1m vi c\u1EE7a phi\xEAn" },
      conversion: { label: "Chuy\u1EC3n \u0111\u1ED5i", unit: "%", group: "sales", hint: "SL b\xE1n thu\u1EA7n \xF7 ng\u01B0\u1EDDi xem" }
    };
    KPI_OPS = { ">=": "\u2265", "<=": "\u2264" };
  }
});

// src/lib/spu-tracking.ts
var DEFAULT_SPU_RULES;
var init_spu_tracking = __esm({
  "src/lib/spu-tracking.ts"() {
    "use strict";
    DEFAULT_SPU_RULES = {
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
  }
});

// src/lib/spu-rules.ts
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
async function loadVideoWinRules() {
  const { data } = await sb.core().from("settings").select("value").eq("key", SPU_RULES_KEY).maybeSingle();
  return mergeSpuRules(data?.value).video;
}
var SPU_RULES_KEY, num;
var init_spu_rules = __esm({
  "src/lib/spu-rules.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_kpi_constants();
    init_spu_tracking();
    SPU_RULES_KEY = "spu_rules";
    num = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
  }
});

// packages/ncptsp-core/shim/next-cache.ts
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
function revalidateTag(tag, profile) {
  const base = process.env.APP_URL?.replace(/\/$/, "");
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) return;
  void fetch(`${base}/api/internal/revalidate`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ tags: [tag], profile: profile ?? { expire: 0 } }),
    signal: AbortSignal.timeout(1e4)
  }).catch((e) => console.error("revalidate webhook l\u1ED7i", tag, e));
}
var slots, argKey;
var init_next_cache = __esm({
  "packages/ncptsp-core/shim/next-cache.ts"() {
    "use strict";
    slots = /* @__PURE__ */ new Map();
    argKey = (args) => {
      try {
        return JSON.stringify(args) ?? "undefined";
      } catch {
        return String(args.length);
      }
    };
  }
});

// src/lib/cache-tags.ts
function bust(...tags) {
  for (const t of tags) {
    try {
      revalidateTag(t, { expire: 0 });
    } catch {
    }
  }
}
var TAG;
var init_cache_tags = __esm({
  "src/lib/cache-tags.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    TAG = {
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
  }
});

// src/lib/spu-alias.ts
async function loadSpuAliases() {
  try {
    return new Map((await cached()).map((r) => [r.old_code.toUpperCase(), r.new_code.toUpperCase()]));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
var cached, oldCodesOf;
var init_spu_alias = __esm({
  "src/lib/spu-alias.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    cached = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().from("spu_aliases").select("old_code, new_code").order("old_code").range(a, b)),
      ["spu-aliases", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    oldCodesOf = (aliases, code) => [...aliases].filter(([, n]) => n === code.toUpperCase()).map(([o2]) => o2);
  }
});

// src/lib/date-range.ts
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
var DAY_MS, shiftDay;
var init_date_range = __esm({
  "src/lib/date-range.ts"() {
    "use strict";
    DAY_MS = 864e5;
    shiftDay = (d, n) => new Date(Date.parse(d) + n * DAY_MS).toISOString().slice(0, 10);
  }
});

// src/lib/tiktok/name.ts
var normTikTokName, TT_NAME_PREFIX;
var init_name = __esm({
  "src/lib/tiktok/name.ts"() {
    "use strict";
    normTikTokName = (s) => s.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
    TT_NAME_PREFIX = "ttn:";
  }
});

// src/lib/vn-date.ts
var VN_DAY_FMT;
var init_vn_date = __esm({
  "src/lib/vn-date.ts"() {
    "use strict";
    VN_DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  }
});

// src/lib/db-gate.ts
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
var MAX, running, waiting, isTimeout2;
var init_db_gate = __esm({
  "src/lib/db-gate.ts"() {
    "use strict";
    MAX = 3;
    running = 0;
    waiting = [];
    isTimeout2 = (e) => !!e && (e.code === "57014" || /statement timeout|canceling statement/i.test(e.message ?? ""));
  }
});

// src/lib/read-split.ts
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
var DAY, isMissingFunction;
var init_read_split = __esm({
  "src/lib/read-split.ts"() {
    "use strict";
    init_paging();
    DAY = 864e5;
    isMissingFunction = (e) => {
      const x = e;
      return !!x && (x.code === "42883" || x.code === "PGRST202" || /could not find the function/i.test(x.message ?? ""));
    };
  }
});

// src/lib/daily-sales.ts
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
var DAY2, JOB_POOL, vnDay, addDays, CHANNEL_OF_SOURCE, channelOfSource, winCache, chunks, SPAN_DAYS, salesCached;
var init_daily_sales = __esm({
  "src/lib/daily-sales.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    init_name();
    init_vn_date();
    init_db_gate();
    init_read_split();
    DAY2 = 864e5;
    JOB_POOL = 4;
    vnDay = (iso) => VN_DAY_FMT.format(new Date(iso));
    addDays = (d, n) => new Date(Date.parse(d) + n * DAY2).toISOString().slice(0, 10);
    CHANNEL_OF_SOURCE = [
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
    channelOfSource = (source) => {
      const s = String(source ?? "").normalize("NFC");
      return CHANNEL_OF_SOURCE.find(([re]) => re.test(s))?.[1] ?? "khac";
    };
    winCache = null;
    chunks = (l, n) => {
      const o2 = [];
      for (let i = 0; i < l.length; i += n) o2.push(l.slice(i, i + n));
      return o2;
    };
    SPAN_DAYS = 92;
    salesCached = unstable_cache(
      async (q, day) => {
        void day;
        return loadDailySalesDb(q);
      },
      ["daily-sales", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
  }
});

// src/lib/format.ts
var init_format = __esm({
  "src/lib/format.ts"() {
    "use strict";
  }
});

// src/lib/data.ts
function todayVN() {
  return VN_DAY_FMT.format(/* @__PURE__ */ new Date());
}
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
async function getSalesByChannel(code, from, to) {
  const rows = await loadDailySales({ codes: [code], from, to, keepWarranty: true });
  const by = /* @__PURE__ */ new Map();
  for (const r of rows) by.set(r.channel, (by.get(r.channel) ?? 0) + r.qty_sold - r.qty_returned);
  return [...by].map(([channel, qty_net]) => ({ channel, qty_net })).sort((a, b) => b.qty_net - a.qty_net);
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
async function getProductInfo(codes) {
  const unique = [...new Set(codes.map((c) => c.toUpperCase()))];
  if (!unique.length) return {};
  const out = {};
  const missing = [];
  for (const c of unique) {
    const cached3 = catalogCache.get(c);
    if (cached3) out[c] = cached3;
    else missing.push(c);
  }
  if (missing.length) {
    const chunks2 = [];
    for (let i = 0; i < missing.length; i += 200) chunks2.push(missing.slice(i, i + 200));
    const [results, own] = await Promise.all([
      Promise.all(chunks2.map((c) => sb.sales().from("catalog").select("code, name, image_url").in("code", c))),
      Promise.all(chunks2.map(async (c) => {
        const r = await sb.sales().from("spu_images").select("code, image_url, name").in("code", c);
        return r.error ? sb.sales().from("spu_images").select("code, image_url").in("code", c) : r;
      }))
    ]);
    const ownImg = /* @__PURE__ */ new Map();
    for (const { data } of own) for (const r of data ?? []) ownImg.set(String(r.code).toUpperCase(), { image_url: r.image_url ?? null, name: r.name ?? null });
    for (const { data, error } of results) {
      if (error) {
        console.error("getProductInfo:", error.message);
        continue;
      }
      for (const p of data) {
        const o2 = ownImg.get(String(p.code).toUpperCase());
        const item = { product_code: p.code, name: o2?.name || p.name, image_url: o2?.image_url ?? p.image_url };
        catalogCache.set(p.code, item);
        out[p.code] = item;
      }
    }
  }
  return out;
}
var CHANNELS, one, isDate, limitByTeams, getAccounts, getPostsPageCached, catalogCache, getLatestSyncLogs;
var init_data = __esm({
  "src/lib/data.ts"() {
    "use strict";
    init_server_only();
    init_date_range();
    init_daily_sales();
    init_next_cache();
    init_admin();
    init_cache_tags();
    init_vn_date();
    init_format();
    CHANNELS = {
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
    one = (v) => Array.isArray(v) ? v[0] : v;
    isDate = (v) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
    limitByTeams = (accounts, f) => f.teams.length ? accounts.filter((a) => !!a.team_id && f.teams.includes(a.team_id)) : accounts;
    getAccounts = unstable_cache(async () => {
      const { data, error } = await sb.social().from("channels").select("id, name, platform, team_id").eq("is_active", true).order("created_at").order("id");
      if (error) throw error;
      return data.map((a, i) => ({ ...a, color: `var(--series-${i % 8 + 1})` }));
    }, ["accounts"], { tags: [TAG.channels], revalidate: 3600 });
    getPostsPageCached = unstable_cache(getPostsPage, ["posts-page", "v1"], { tags: [TAG.sync], revalidate: 21600 });
    catalogCache = /* @__PURE__ */ new Map();
    getLatestSyncLogs = unstable_cache(async () => {
      const { data, error } = await sb.core().from("sync_runs").select("job, channel_id, status, message, finished_at").order("started_at", { ascending: false }).limit(200);
      if (error) throw error;
      const seen = /* @__PURE__ */ new Map();
      for (const l of data) {
        const key = `${l.job}|${l.channel_id ?? ""}`;
        if (!seen.has(key)) seen.set(key, l);
      }
      return [...seen.values()];
    }, ["sync-logs"], { tags: [TAG.sync], revalidate: 600 });
  }
});

// src/lib/tags.ts
var TEST_SHAPE, isTestCode, isSystemTestCode;
var init_tags = __esm({
  "src/lib/tags.ts"() {
    "use strict";
    TEST_SHAPE = /^t(?:[1-9][0-9]{4,}|[a-z]{1,2}[0-9]+)$/;
    isTestCode = (code) => TEST_SHAPE.test(code.toLowerCase());
    isSystemTestCode = (code, createdBy) => !!createdBy && isTestCode(code);
  }
});

// src/lib/roles.ts
var ROLE_LABELS, ROLES, roleLabel, normalizeRole;
var init_roles = __esm({
  "src/lib/roles.ts"() {
    "use strict";
    ROLE_LABELS = {
      admin: "Qu\u1EA3n l\xFD",
      rnd: "R&D",
      design3d: "Thi\u1EBFt k\u1EBF 3D",
      media: "Media"
    };
    ROLES = Object.keys(ROLE_LABELS);
    roleLabel = (role, teamName) => role === "rnd" && teamName ? `${ROLE_LABELS.rnd} \xB7 ${teamName}` : ROLE_LABELS[role];
    normalizeRole = (r) => r === "saobien" ? "rnd" : r;
  }
});

// packages/ncptsp-core/shim/session-worker.ts
var import_node_async_hooks, mutUserAls;
var init_session_worker = __esm({
  "packages/ncptsp-core/shim/session-worker.ts"() {
    "use strict";
    import_node_async_hooks = require("node:async_hooks");
    init_admin();
    init_roles();
    mutUserAls = new import_node_async_hooks.AsyncLocalStorage();
  }
});

// src/lib/spu-code.ts
var init_spu_code = __esm({
  "src/lib/spu-code.ts"() {
    "use strict";
  }
});

// src/lib/code-links.ts
async function loadCodeLinks() {
  const { data, error } = await sb.rnd().from("product_code_links").select("id, product_id, test_code, sku_code, launch_date, note, created_at").order("created_at");
  if (error) return [];
  return data ?? [];
}
var init_code_links = __esm({
  "src/lib/code-links.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_daily_sales();
    init_session_worker();
    init_tags();
    init_spu_code();
    init_vn_date();
  }
});

// src/lib/rnd-options.ts
var CYCLE, o, DEFAULT_OPTIONS;
var init_rnd_options = __esm({
  "src/lib/rnd-options.ts"() {
    "use strict";
    CYCLE = [1, 13, 3, 15, 9, 16, 4, 12, 7, 14, 2, 17];
    o = (values) => values.map((value, i) => ({ value, color: CYCLE[i % CYCLE.length] }));
    DEFAULT_OPTIONS = {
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
  }
});

// src/lib/pipeline-constants.ts
var PRODUCT_GROUPS, APPROVAL_FROM_LABEL, APPROVAL_TO_LABEL, RESULT_TO, GROUP_OPTS;
var init_pipeline_constants = __esm({
  "src/lib/pipeline-constants.ts"() {
    "use strict";
    init_vn_date();
    PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
    APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
    APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
    RESULT_TO = { win: "WIN", win_traffic: "WIN TRAFFIC", win_sp: "WIN SP", fail: "FAIL", testing: "\u0110ang test" };
    GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));
  }
});

// src/lib/pipeline.ts
async function getTeams(activeOnly = false) {
  const all = await allTeams();
  return activeOnly ? all.filter((t) => t.is_active) : all;
}
async function myQueue(u) {
  const products = async (ids) => {
    if (!ids.length) return /* @__PURE__ */ new Map();
    const { data } = await sb.rnd().from("products").select("*").in("id", ids);
    return new Map(data.map((p) => [p.id, p]));
  };
  const entry = (p, what, when, tone) => p && !p.killed_at ? [{ id: p.id, st_code: p.st_code, code: p.code, name: p.name, what, when, tone }] : [];
  const today = VN_DAY_FMT.format(/* @__PURE__ */ new Date());
  const group = (title, items, passive = false) => items.length ? [{ title, items, ...passive ? { passive } : {} }] : [];
  const isLead = u.role === "admin" || u.is_team_lead, isRnd = u.role === "admin" || u.role === "rnd";
  const scoped = () => {
    const q = sb.rnd().from("products").select("*");
    const mine = [u.team_id, u.team2_id].filter(Boolean).map((t) => `team_id.eq.${t}`);
    return u.role === "admin" ? q : q.or([...mine, "team_id.is.null"].join(","));
  };
  const assigned = async () => {
    const [{ data: myDesign }, { data: myMedia }] = await Promise.all([
      sb.rnd().from("design_tasks").select("product_id, status, review_note").eq("assignee_id", u.id).in("status", ["todo", "doing", "redo"]),
      sb.rnd().from("media_requests").select("product_id, request_type, status, deadline, approval, review_note").eq("assignee_id", u.id).neq("status", "done")
    ]);
    const own = await products([...myDesign ?? [], ...myMedia ?? []].map((t) => t.product_id));
    return [
      ...group("V\u1EBD 3D \u0111\u01B0\u1EE3c giao", (myDesign ?? []).flatMap((t) => entry(
        own.get(t.product_id),
        t.status === "redo" ? `S\u1EEDa l\u1EA1i 3D: ${t.review_note ?? ""}` : t.status === "doing" ? "\u0110ang v\u1EBD 3D" : "V\u1EBD 3D",
        null,
        t.status === "redo" ? "warn" : void 0
      ))),
      ...group("Y\xEAu c\u1EA7u quay video \u0111\u01B0\u1EE3c giao (b\u1EA3ng Ho\xE0n th\xE0nh m\u1EABu)", (myMedia ?? []).flatMap((t) => entry(
        own.get(t.product_id),
        t.approval === "redo" ? `S\u1EEDa l\u1EA1i ${t.request_type}: ${t.review_note ?? ""}` : `${t.status === "doing" ? "\u0110ang l\xE0m" : "C\u1EA7n l\xE0m"}: ${t.request_type}`,
        t.deadline,
        t.deadline && t.deadline < today ? "bad" : t.approval === "redo" ? "warn" : void 0
      )))
    ];
  };
  const pending = async () => {
    if (!isLead) return [];
    const { data: pend } = await scoped().eq("approval", "pending").is("killed_at", null);
    return group("Ch\u1EDD b\u1EA1n duy\u1EC7t m\u1EABu", (pend ?? []).flatMap((p) => entry(p, "Duy\u1EC7t m\u1EABu s\u01B0u t\u1EA7m", p.updated_at)));
  };
  const results = async () => {
    if (!isLead) return [];
    const { data } = await scoped().in("stage", ["p4", "p5"]);
    const all = data ?? [];
    const withCode = all.filter((p) => p.code);
    const [{ data: decs }, { data: evs }] = withCode.length ? await Promise.all([
      sb.rnd().from("current_decisions").select("product_id, result, suggested").in("product_id", withCode.map((p) => p.id)),
      sb.rnd().from("evaluations").select("code, result").in("code", withCode.map((p) => p.code))
    ]) : [{ data: [] }, { data: [] }];
    const res = new Map((evs ?? []).map((e) => [e.code, e.result]));
    const label = (r) => RESULT_TO[r] ?? "FAIL";
    const decided = new Set((decs ?? []).map((d) => d.product_id));
    const ready = all.filter((p) => !p.killed_at).flatMap((p) => {
      const r = p.code ? res.get(p.code) : void 0;
      if (p.stage === "p5") return decided.has(p.id) ? [] : entry(p, `H\u1EC7 th\u1ED1ng \u0111\xE1nh gi\xE1 ${label(r ?? "win")} \u2014 duy\u1EC7t th\u01B0\u01A1ng m\u1EA1i ho\xE1 (P6)`);
      return p.stage === "p4" && r && r !== "testing" ? entry(p, `H\u1EC7 th\u1ED1ng \u0111\u1EC1 xu\u1EA5t ${label(r)} \u2014 x\xE1c nh\u1EADn k\u1EBFt qu\u1EA3`) : [];
    });
    const drifted = withCode.flatMap((p) => {
      const d = decs?.find((x) => x.product_id === p.id), e = evs?.find((x) => x.code === p.code);
      if (!d || !e || e.result === "testing" || e.result === d.result || e.result === d.suggested) return [];
      return [{
        id: p.id,
        st_code: p.st_code,
        code: p.code,
        name: p.name,
        tone: "warn",
        what: `\u0110\xE3 duy\u1EC7t ${label(d.result)}, h\u1EC7 th\u1ED1ng nay \u0111\u1EC1 xu\u1EA5t ${label(e.result)} \u2014 xem l\u1EA1i \u1EDF b\u1EA3ng Win`
      }];
    });
    return [...group("Ch\u1EDD b\u1EA1n duy\u1EC7t k\u1EBFt qu\u1EA3 / th\u01B0\u01A1ng m\u1EA1i ho\xE1", ready), ...group("\u0110\u1EC1 xu\u1EA5t \u0111\u1ED5i sau k\u1EBFt lu\u1EADn", drifted)];
  };
  const mediaWins = async () => {
    if (!(isRnd || u.is_team_lead)) return [];
    const { data: wins } = await sb.rnd().from("evaluations").select("code, result, product_id, product:products(name, stage, media_review, created_by)").in("result", ["win", "win_traffic", "win_sp"]).eq("age", "new").not("product_id", "is", null);
    return group("\u{1F514} Media test WIN \u2014 ch\u1EDD team xem x\xE9t", (wins ?? []).filter((w) => w.product && !w.product.stage && !w.product.media_review && isSystemTestCode(w.code, w.product.created_by)).map((w) => ({
      id: w.product_id,
      st_code: null,
      code: w.code,
      name: w.product.name,
      what: `Media test ${RESULT_TO[w.result] ?? w.result} \u2014 xem x\xE9t \u0111\u01B0a v\xE0o quy tr\xECnh R&D (Dashboard \u203A Lu\u1ED3ng Media)`
    })));
  };
  const myTestCodes = async () => {
    const { data: ps } = await sb.rnd().from("products").select("id, code, name, stage, created_at, media_review, media_review_at, killed_at, created_by").eq("created_by", u.id).like("code", "T%").is("killed_at", null).order("created_at", { ascending: false }).limit(300);
    const mine = (ps ?? []).filter((p) => isSystemTestCode(p.code, p.created_by));
    if (!mine.length) return [];
    const [{ data: evs }, links] = await Promise.all([
      sb.rnd().from("evaluations").select("code, result, metrics").in("code", mine.map((p) => p.code)),
      loadCodeLinks()
    ]);
    const ev = new Map((evs ?? []).map((e) => [e.code, e]));
    const linked = new Set(links.map((l) => l.product_id));
    const row = (p, what, when, tone) => ({ id: p.id, st_code: null, code: p.code, name: p.name, what, when, tone });
    const noVideo = mine.filter((p) => !p.stage && !p.media_review && !Number(ev.get(p.code)?.metrics?.videos ?? 0));
    const winWait = mine.filter((p) => !p.stage && !p.media_review && ["win", "win_traffic", "win_sp"].includes(ev.get(p.code)?.result ?? ""));
    const taken = mine.filter((p) => p.stage && p.media_review === "accepted");
    return [
      ...group("M\xE3 test ch\u01B0a \u0111\u0103ng video", noVideo.map((p) => row(p, `\u0110\u0103ng video g\u1EAFn #${p.code} \u0111\u1EC3 h\u1EC7 th\u1ED1ng b\u1EAFt \u0111\u1EA7u ch\u1EA5m KPI`, p.created_at))),
      ...group("M\xE3 test \u0111\xE3 WIN \u2014 ch\u1EDD R&D xem x\xE9t", winWait.map((p) => row(p, `Media test ${RESULT_TO[ev.get(p.code).result] ?? "WIN"} \u2014 R&D / tr\u01B0\u1EDFng team \u0111ang xem x\xE9t \u0111\u01B0a v\xE0o quy tr\xECnh`)), true),
      ...group("M\xE3 test \u0111\xE3 \u0111\u01B0\u1EE3c \u0111\u01B0a v\xE0o R&D", taken.map((p) => row(p, `R&D \u0111\xE3 nh\u1EADn (${p.stage === "p4" ? "v\xE0o th\u1EB3ng P4" : "l\xE0m l\u1EA1i t\u1EEB P1"})${linked.has(p.id) ? "" : " \xB7 ch\u1EDD g\u1EAFn m\xE3 SPU khi m\u1EDF b\xE1n"}`, p.media_review_at)), true)
    ];
  };
  const linkSku = async () => {
    if (!isRnd) return [];
    const { data: ps } = await sb.rnd().from("products").select("id, code, name, stage, media_review_at, created_by").eq("media_review", "accepted").like("code", "T%").is("killed_at", null).limit(500);
    const taken = (ps ?? []).filter((p) => p.stage && isSystemTestCode(p.code, p.created_by));
    if (!taken.length) return [];
    const linked = new Set((await loadCodeLinks()).map((l) => l.product_id));
    return group("G\u1EAFn m\xE3 SPU + ng\xE0y m\u1EDF b\xE1n (m\u1EABu t\u1EEB lu\u1ED3ng Media)", taken.filter((p) => !linked.has(p.id)).map((p) => ({
      id: p.id,
      st_code: null,
      code: p.code,
      name: p.name,
      when: p.media_review_at,
      href: "/rnd/test-codes",
      what: "Khi m\u1EDF b\xE1n: g\u1EAFn m\xE3 SPU Sapo + ng\xE0y m\u1EDF b\xE1n (trang M\xE3 SPU test)"
    })));
  };
  const reviews = async () => {
    if (!isRnd) return [];
    const [{ data: dReview }, { data: mReview }] = await Promise.all([
      sb.rnd().from("design_tasks").select("product_id, submitted_at").eq("status", "review"),
      sb.rnd().from("media_requests").select("product_id, done_at").eq("approval", "pending")
    ]);
    const rv = await products([...dReview ?? [], ...mReview ?? []].map((t) => t.product_id));
    return group("Ch\u1EDD duy\u1EC7t 3D / source", [
      ...(dReview ?? []).flatMap((t) => entry(rv.get(t.product_id), "Duy\u1EC7t b\u1EA3n 3D", t.submitted_at)),
      ...(mReview ?? []).flatMap((t) => entry(rv.get(t.product_id), "Duy\u1EC7t source media", t.done_at))
    ]);
  };
  const nextSteps = async () => {
    if (!isRnd) return [];
    const [{ data: stuck }, { data: d }, { data: m }] = await Promise.all([
      sb.rnd().from("products").select("*").in("stage", ["p1", "p2", "p3", "p4"]).is("killed_at", null).match(u.role === "admin" ? {} : { created_by: u.id }),
      // Bản ghi do luật tự động tạo ra nhưng chưa ai nhận (chưa giao người vẽ / người phụ trách media)
      sb.rnd().from("design_tasks").select("product_id").is("assignee_id", null).neq("status", "done"),
      sb.rnd().from("media_requests").select("product_id").is("assignee_id", null).neq("status", "done")
    ]);
    const noDesigner = new Set((d ?? []).map((x) => x.product_id)), noMedia = new Set((m ?? []).map((x) => x.product_id));
    return group("C\u1EA7n l\xE0m b\u01B0\u1EDBc ti\u1EBFp theo", (stuck ?? []).flatMap((p) => p.stage === "p1" ? entry(p, "B\u1EA5m \u201CB\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t\u201D (trang m\u1EABu)", p.stage_at) : p.stage === "p2" && noDesigner.has(p.id) ? entry(p, "Giao ng\u01B0\u1EDDi v\u1EBD 3D (b\u1EA3ng S\u1EA3n xu\u1EA5t m\u1EABu)", p.stage_at) : p.stage === "p3" && noMedia.has(p.id) ? entry(p, "Giao ng\u01B0\u1EDDi quay video tr\xEAn tay (b\u1EA3ng Ho\xE0n th\xE0nh m\u1EABu)", p.stage_at) : (p.stage === "p3" || p.stage === "p4") && !p.code ? entry(p, "G\u1EAFn m\xE3 SPU tr\u01B0\u1EDBc khi \u0111\u0103ng video (b\u1EA3ng Ho\xE0n th\xE0nh m\u1EABu)", p.stage_at) : []));
  };
  const drafts = async () => {
    if (!isRnd) return [];
    const { data: rejected } = await sb.rnd().from("products").select("*").eq("created_by", u.id).in("approval", ["draft", "rejected"]).is("killed_at", null);
    return group("M\u1EABu s\u01B0u t\u1EA7m c\u1EE7a b\u1EA1n", (rejected ?? []).flatMap((p) => entry(p, p.approval === "rejected" ? `Kh\xF4ng duy\u1EC7t: ${p.approval_note ?? ""}` : "Nh\xE1p \u2014 ch\u01B0a g\u1EEDi duy\u1EC7t", p.updated_at, p.approval === "rejected" ? "warn" : void 0)));
  };
  const canTest = u.role === "admin" || u.role === "rnd" || u.role === "media";
  return (await Promise.all([assigned(), pending(), results(), mediaWins(), reviews(), nextSteps(), linkSku(), canTest ? myTestCodes() : [], drafts()])).flat();
}
var allTeams, getAllProfiles, rndOptionsRaw;
var init_pipeline = __esm({
  "src/lib/pipeline.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    init_tags();
    init_code_links();
    init_session_worker();
    init_rnd_options();
    init_pipeline_constants();
    init_vn_date();
    allTeams = unstable_cache(async () => {
      const { data, error } = await sb.core().from("teams").select("id, name, is_active").order("name");
      if (error) throw error;
      return data;
    }, ["teams"], { tags: [TAG.teams], revalidate: 3600 });
    getAllProfiles = unstable_cache(async () => {
      const { data, error } = await sb.core().from("profiles").select("id, full_name, role, is_active, team_id").order("full_name");
      if (error) throw error;
      return data;
    }, ["profiles-basic", "v2"], { tags: [TAG.profiles], revalidate: 3600 });
    rndOptionsRaw = unstable_cache(async () => {
      const { data } = await sb.core().from("settings").select("value").eq("key", "rnd_options").maybeSingle();
      return data?.value ?? {};
    }, ["rnd-options"], { tags: [TAG.rndOptions], revalidate: 3600 });
  }
});

// src/lib/meta/graph.ts
function appSecretProof(token) {
  const secret = process.env.FB_APP_SECRET;
  return secret ? (0, import_node_crypto.createHmac)("sha256", secret).update(token).digest("hex") : null;
}
async function graph(path, params, retries = 3) {
  const url = new URL(`${GRAPH}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const proof = params.access_token ? appSecretProof(params.access_token) : null;
  if (proof) url.searchParams.set("appsecret_proof", proof);
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();
  if (json.error) {
    if (RATE_LIMIT_CODES.has(json.error.code) && retries > 0) {
      await new Promise((r) => setTimeout(r, (4 - retries) * 5e3));
      return graph(path, params, retries - 1);
    }
    if ((TRANSIENT_CODES.has(json.error.code) || json.error.is_transient === true) && retries > 1) {
      await new Promise((r) => setTimeout(r, (4 - retries) * 2e3 + 1500));
      return graph(path, params, retries - 1);
    }
    throw new GraphError(json.error.code, json.error.message);
  }
  return json;
}
async function graphAll(path, params, maxPages = 20) {
  const out = [];
  let page = await graph(path, params);
  out.push(...page.data);
  for (let i = 1; i < maxPages && page.paging?.next && page.paging.cursors?.after; i++) {
    page = await graph(path, { ...params, after: page.paging.cursors.after });
    out.push(...page.data);
  }
  return out;
}
var import_node_crypto, GRAPH_VERSION, GRAPH, GraphError, RATE_LIMIT_CODES, TRANSIENT_CODES;
var init_graph = __esm({
  "src/lib/meta/graph.ts"() {
    "use strict";
    init_server_only();
    import_node_crypto = require("node:crypto");
    GRAPH_VERSION = "v26.0";
    GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;
    GraphError = class extends Error {
      constructor(code, message) {
        super(`Graph ${code}: ${message}`);
        this.code = code;
      }
    };
    RATE_LIMIT_CODES = /* @__PURE__ */ new Set([4, 17, 32, 613]);
    TRANSIENT_CODES = /* @__PURE__ */ new Set([1, 2]);
  }
});

// src/lib/meta/token.ts
function metaTokens() {
  const out = [];
  if (process.env.FB_USER_TOKEN) out.push({ source: "user", token: process.env.FB_USER_TOKEN });
  if (process.env.FB_SYSTEM_TOKEN) out.push({ source: "system", token: process.env.FB_SYSTEM_TOKEN });
  return out;
}
async function inspectToken(source, token) {
  const base = { source, owner: null, expiresAt: null, daysLeft: null, scopes: [], missing: REQUIRED_SCOPES };
  try {
    const appToken = process.env.FB_APP_ID && process.env.FB_APP_SECRET ? `${process.env.FB_APP_ID}|${process.env.FB_APP_SECRET}` : token;
    const dbg = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/debug_token`);
    dbg.searchParams.set("input_token", token);
    dbg.searchParams.set("access_token", appToken);
    const me = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me`);
    me.searchParams.set("fields", "name");
    me.searchParams.set("access_token", token);
    const proof = appSecretProof(token);
    if (proof) me.searchParams.set("appsecret_proof", proof);
    const [d, m] = await Promise.all([
      fetch(dbg, { next: { revalidate: 3600 } }).then((r) => r.json()),
      fetch(me, { next: { revalidate: 3600 } }).then((r) => r.json()).catch(() => ({}))
    ]);
    if (d.error && [4, 17, 32, 613].includes(d.error.code)) return { ...base, valid: true, missing: [], error: d.error.message };
    if (d.error) return { ...base, valid: false, error: d.error.message };
    const data = d.data ?? {};
    const exp = Math.min(...[data.expires_at, data.data_access_expires_at].filter((x) => !!x), Infinity);
    const scopes = data.scopes ?? [];
    return {
      source,
      valid: !!data.is_valid,
      error: data.error?.message,
      owner: m?.name ?? null,
      expiresAt: Number.isFinite(exp) ? new Date(exp * 1e3) : null,
      daysLeft: Number.isFinite(exp) ? Math.floor((exp * 1e3 - Date.now()) / DAY_MS2) : null,
      scopes,
      missing: REQUIRED_SCOPES.filter((s) => !scopes.includes(s))
    };
  } catch (e) {
    return { ...base, valid: false, error: e instanceof Error ? e.message : String(e) };
  }
}
async function tokenStatuses() {
  const fp = metaTokens().map((t) => `${t.source}:${t.token.slice(-8)}`).join("|");
  const list = await cachedStatuses(fp);
  return list.map((t) => ({ ...t, expiresAt: t.expiresAt ? new Date(t.expiresAt) : null }));
}
var TOKEN_LABELS, REQUIRED_SCOPES, DAY_MS2, cachedStatuses;
var init_token = __esm({
  "src/lib/meta/token.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_graph();
    init_cache_tags();
    TOKEN_LABELS = { system: "Ng\u01B0\u1EDDi d\xF9ng h\u1EC7 th\u1ED1ng", user: "Token c\xE1 nh\xE2n" };
    REQUIRED_SCOPES = ["pages_show_list", "pages_read_engagement", "read_insights", "pages_read_user_content"];
    DAY_MS2 = 864e5;
    cachedStatuses = unstable_cache(
      async (fingerprint) => {
        void fingerprint;
        return Promise.all(metaTokens().map((t) => inspectToken(t.source, t.token)));
      },
      ["meta-token-status"],
      { tags: [TAG.metaToken], revalidate: 3600 }
    );
  }
});

// packages/ncptsp-core/shim/next-headers.ts
async function cookies() {
  return {
    getAll: () => [],
    set: () => void 0
  };
}
var init_next_headers = __esm({
  "packages/ncptsp-core/shim/next-headers.ts"() {
    "use strict";
  }
});

// src/lib/nest-thin.ts
function nestAllFromEnv(all, apiUrl) {
  return all === "1" && !!apiUrl;
}
function thinPageParity(check, thin) {
  if (check !== "2") return null;
  if (thin) return { ok: true, via: "nest-all" };
  return void 0;
}
var init_nest_thin = __esm({
  "src/lib/nest-thin.ts"() {
    "use strict";
  }
});

// packages/ncptsp-core/shim/next-navigation.ts
var next_navigation_exports = {};
__export(next_navigation_exports, {
  NestRedirect: () => NestRedirect,
  redirect: () => redirect
});
function redirect(url) {
  throw new NestRedirect(url);
}
var NestRedirect;
var init_next_navigation = __esm({
  "packages/ncptsp-core/shim/next-navigation.ts"() {
    "use strict";
    NestRedirect = class extends Error {
      constructor(url) {
        super("NEST_REDIRECT");
        this.url = url;
        this.name = "NestRedirect";
      }
    };
  }
});

// src/lib/nest.ts
var nest_exports = {};
__export(nest_exports, {
  asQuery: () => asQuery,
  comparePage: () => comparePage,
  encodeMutArgs: () => encodeMutArgs,
  nestAccountEnabled: () => nestAccountEnabled,
  nestAllEnabled: () => nestAllEnabled,
  nestApiUrl: () => nestApiUrl,
  nestGet: () => nestGet,
  nestKpiEnabled: () => nestKpiEnabled,
  nestMeEnabled: () => nestMeEnabled,
  nestModuleEnabled: () => nestModuleEnabled,
  nestMutEnabled: () => nestMutEnabled,
  nestOrLocal: () => nestOrLocal,
  nestOrLocalPublic: () => nestOrLocalPublic,
  nestPost: () => nestPost,
  nestPostsEnabled: () => nestPostsEnabled,
  nestPublicGet: () => nestPublicGet,
  nestPublicPost: () => nestPublicPost,
  nestQlhnEnabled: () => nestQlhnEnabled,
  nestQueryPath: () => nestQueryPath,
  nestRegisterEnabled: () => nestRegisterEnabled,
  nestRndDashboardEnabled: () => nestRndDashboardEnabled,
  nestRndDetailEnabled: () => nestRndDetailEnabled,
  nestRndKanbanEnabled: () => nestRndKanbanEnabled,
  nestRndLibraryEnabled: () => nestRndLibraryEnabled,
  nestRndMilestoneEnabled: () => nestRndMilestoneEnabled,
  nestRndNewEnabled: () => nestRndNewEnabled,
  nestRndSettingsEnabled: () => nestRndSettingsEnabled,
  nestRndSourceEnabled: () => nestRndSourceEnabled,
  nestRndStatsEnabled: () => nestRndStatsEnabled,
  nestRndTabsEnabled: () => nestRndTabsEnabled,
  nestRndTestCodesEnabled: () => nestRndTestCodesEnabled,
  nestRndWorkspaceEnabled: () => nestRndWorkspaceEnabled,
  nestSamplePushEnabled: () => nestSamplePushEnabled,
  nestSamplePushOverviewEnabled: () => nestSamplePushOverviewEnabled,
  nestSetupEnabled: () => nestSetupEnabled,
  nestShellEnabled: () => nestShellEnabled,
  nestSpuEnabled: () => nestSpuEnabled,
  nestTasksEnabled: () => nestTasksEnabled,
  nestTeamEnabled: () => nestTeamEnabled,
  nestThin: () => nestThin,
  nestTiktokEnabled: () => nestTiktokEnabled,
  nestUsersEnabled: () => nestUsersEnabled,
  pageParity: () => pageParity,
  parityScrub: () => parityScrub,
  stableJson: () => stableJson,
  viaNest: () => viaNest,
  viaNestPublic: () => viaNestPublic
});
function nestApiUrl() {
  if (process.env.NCPTSP_WORKER === "1") return null;
  const raw = process.env.NEST_API_URL?.replace(/\/$/, "");
  return raw || null;
}
function nestAllEnabled() {
  return nestAllFromEnv(process.env.USE_NEST_ALL, nestApiUrl());
}
function nestThin() {
  return nestAllEnabled();
}
function nestModuleEnabled(module2) {
  return nestAllEnabled() || process.env[`USE_NEST_${module2}`] === "1" && !!nestApiUrl();
}
function nestMutEnabled(module2) {
  return nestAllEnabled() || process.env.USE_NEST_MUT === "1" && !!nestApiUrl() || nestModuleEnabled(`MUT_${module2}`);
}
function asQuery(sp) {
  const out = {};
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}
function nestQueryPath(path, query) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (k === "check" || v === "") continue;
    p.set(k, v);
  }
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
async function nestToken() {
  const token = (await cookies()).get("nt_at")?.value;
  if (!token) throw new Error("Ch\u01B0a \u0111\u0103ng nh\u1EADp");
  return token;
}
function nestErrorMessage(status, body) {
  try {
    const json = JSON.parse(body);
    if (typeof json.message === "string") return json.message;
    if (Array.isArray(json.message)) return json.message.map(String).join("; ");
  } catch {
  }
  return body || `Nest ${status}`;
}
function nestTransportRetry(e) {
  const msg = e instanceof Error ? e.message : String(e);
  const cause = e && typeof e === "object" && "cause" in e ? e.cause : void 0;
  return msg === "fetch failed" || cause?.code === "UND_ERR_SOCKET" || /ECONNREFUSED|ECONNRESET|other side closed|socket hang up/i.test(cause?.message ?? msg);
}
async function nestFetch(url, init) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      return await fetch(url, { cache: "no-store", ...init });
    } catch (e) {
      last = e;
      if (!nestTransportRetry(e) || i === 2) break;
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
  throw new Error(
    last instanceof Error && nestTransportRetry(last) ? "Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c Nest API (localhost:3001). Ch\u1EA1y `pnpm start:dev` trong BE_T6." : last instanceof Error ? last.message : "L\u1ED7i g\u1ECDi Nest API"
  );
}
async function nestGet(path, token) {
  const base = nestApiUrl();
  if (!base) throw new Error("Thi\u1EBFu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    headers: { Authorization: `Bearer ${token ?? await nestToken()}` }
  });
  if (res.status === 404) {
    const { notFound } = await Promise.resolve().then(() => (init_next_navigation(), next_navigation_exports));
    notFound();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json();
}
async function nestPost(path, body, token) {
  const base = nestApiUrl();
  if (!base) throw new Error("Thi\u1EBFu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token ?? await nestToken()}`,
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json();
}
async function nestPublicGet(path) {
  const base = nestApiUrl();
  if (!base) throw new Error("Thi\u1EBFu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json();
}
async function nestPublicPost(path, body) {
  const base = nestApiUrl();
  if (!base) throw new Error("Thi\u1EBFu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json();
}
async function encodeFile(file) {
  const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  return { $file: { name: file.name, type: file.type, b64 } };
}
async function encodeMutArgs(args) {
  return Promise.all(args.map(async (arg) => {
    if (typeof File !== "undefined" && arg instanceof File) return encodeFile(arg);
    if (typeof FormData !== "undefined" && arg instanceof FormData) {
      const form = {};
      for (const [k, v] of arg.entries()) {
        const encoded = typeof v === "string" ? v : await encodeFile(v);
        if (k in form) {
          const cur = form[k];
          form[k] = Array.isArray(cur) ? [...cur, encoded] : [cur, encoded];
        } else form[k] = encoded;
      }
      return { $form: form };
    }
    return arg;
  }));
}
function unwrapMutResult(result) {
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    throw Object.assign(new Error("NEST_REDIRECT"), { $redirect: result.$redirect });
  }
  if (result && typeof result === "object" && "$ok" in result && Object.keys(result).length === 1) {
    return void 0;
  }
  return result;
}
async function nestOrLocal(enabled, path, local) {
  if (enabled) return nestGet(path);
  if (nestThin()) throw new Error("USE_NEST_ALL: kh\xF4ng fallback local");
  return local();
}
async function nestOrLocalPublic(enabled, path, local) {
  if (enabled) return nestPublicGet(path);
  if (nestThin()) throw new Error("USE_NEST_ALL: kh\xF4ng fallback local");
  return local();
}
async function pageParity(check, enabled, path, data, local) {
  const skipped = thinPageParity(check, nestThin());
  if (skipped !== void 0) return skipped;
  if (enabled) {
    try {
      return { ok: stableJson(await local()) === stableJson(data), via: "nest-flag" };
    } catch (e) {
      return { ok: false, via: "nest-flag", error: e instanceof Error ? e.message : String(e) };
    }
  }
  return comparePage(path, data, "local");
}
async function viaNest(module2, op, args, local) {
  if (!nestMutEnabled(module2)) {
    if (nestThin()) throw new Error("USE_NEST_ALL: kh\xF4ng fallback mutation local");
    return local();
  }
  const result = await nestPost(`/mut/${module2}/${op}`, { args: await encodeMutArgs(args) });
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    const { redirect: redirect2 } = await Promise.resolve().then(() => (init_next_navigation(), next_navigation_exports));
    redirect2(result.$redirect);
  }
  return unwrapMutResult(result);
}
async function viaNestPublic(op, args, local) {
  if (!nestRegisterEnabled()) {
    if (nestThin()) throw new Error("USE_NEST_ALL: kh\xF4ng fallback register local");
    return local();
  }
  const result = await nestPublicPost("/register", { args: await encodeMutArgs(args) });
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    const { redirect: redirect2 } = await Promise.resolve().then(() => (init_next_navigation(), next_navigation_exports));
    redirect2(result.$redirect);
  }
  return unwrapMutResult(result);
}
function parityScrub(value) {
  if (typeof value === "string") {
    if (/token=|X-Amz-|\/object\/sign\//.test(value)) return "[signed]";
    if (/\/authenticated\/s--/.test(value)) return value.replace(/s--[A-Za-z0-9_-]+--/g, "s--[signed]--");
    return value;
  }
  if (Array.isArray(value)) return value.map(parityScrub);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "at" && typeof v === "number") continue;
      out[k] = parityScrub(v);
    }
    return out;
  }
  return value;
}
function stableJson(value) {
  return JSON.stringify(parityScrub(value), (_, v) => {
    if (v instanceof Set) return [...v].sort();
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)));
    }
    return v;
  });
}
async function comparePage(path, local, via) {
  if (!nestApiUrl()) {
    return { ok: false, via, error: "Thi\u1EBFu NEST_API_URL" };
  }
  try {
    const remote = await nestGet(path);
    return { ok: stableJson(local) === stableJson(remote), via };
  } catch (e) {
    return { ok: false, via, error: e instanceof Error ? e.message : String(e) };
  }
}
var nestTasksEnabled, nestSpuEnabled, nestKpiEnabled, nestTeamEnabled, nestQlhnEnabled, nestRndStatsEnabled, nestRndTestCodesEnabled, nestRndSettingsEnabled, nestRndLibraryEnabled, nestSamplePushEnabled, nestSamplePushOverviewEnabled, nestRndWorkspaceEnabled, nestRndDashboardEnabled, nestRndMilestoneEnabled, nestRndKanbanEnabled, nestRndDetailEnabled, nestRndNewEnabled, nestMeEnabled, nestShellEnabled, nestPostsEnabled, nestUsersEnabled, nestAccountEnabled, nestRndSourceEnabled, nestRndTabsEnabled, nestSetupEnabled, nestTiktokEnabled, nestRegisterEnabled;
var init_nest = __esm({
  "src/lib/nest.ts"() {
    "use strict";
    init_server_only();
    init_next_headers();
    init_nest_thin();
    nestTasksEnabled = () => nestModuleEnabled("TASKS");
    nestSpuEnabled = () => nestModuleEnabled("SPU");
    nestKpiEnabled = () => nestModuleEnabled("KPI");
    nestTeamEnabled = () => nestModuleEnabled("TEAM");
    nestQlhnEnabled = () => nestModuleEnabled("QLHN");
    nestRndStatsEnabled = () => nestModuleEnabled("RND_STATS");
    nestRndTestCodesEnabled = () => nestModuleEnabled("RND_TEST_CODES");
    nestRndSettingsEnabled = () => nestModuleEnabled("RND_SETTINGS");
    nestRndLibraryEnabled = () => nestModuleEnabled("RND_LIBRARY");
    nestSamplePushEnabled = () => nestModuleEnabled("SAMPLE_PUSH");
    nestSamplePushOverviewEnabled = () => nestModuleEnabled("SAMPLE_PUSH_OVERVIEW");
    nestRndWorkspaceEnabled = () => nestModuleEnabled("RND_WORKSPACE");
    nestRndDashboardEnabled = () => nestModuleEnabled("RND_DASHBOARD");
    nestRndMilestoneEnabled = () => nestModuleEnabled("RND_MILESTONE");
    nestRndKanbanEnabled = () => nestModuleEnabled("RND_KANBAN");
    nestRndDetailEnabled = () => nestModuleEnabled("RND_DETAIL");
    nestRndNewEnabled = () => nestModuleEnabled("RND_NEW");
    nestMeEnabled = () => nestModuleEnabled("ME");
    nestShellEnabled = () => nestModuleEnabled("SHELL");
    nestPostsEnabled = () => nestModuleEnabled("POSTS");
    nestUsersEnabled = () => nestModuleEnabled("USERS");
    nestAccountEnabled = () => nestModuleEnabled("ACCOUNT");
    nestRndSourceEnabled = () => nestModuleEnabled("RND_SOURCE");
    nestRndTabsEnabled = () => nestModuleEnabled("RND_TABS") || nestRndWorkspaceEnabled();
    nestSetupEnabled = () => nestModuleEnabled("SETUP");
    nestTiktokEnabled = () => nestModuleEnabled("TIKTOK");
    nestRegisterEnabled = () => nestModuleEnabled("REGISTER");
  }
});

// packages/ncptsp-core/shim/next-server.ts
var init_next_server = __esm({
  "packages/ncptsp-core/shim/next-server.ts"() {
    "use strict";
  }
});

// src/lib/rnd-workspace-types.ts
var init_rnd_workspace_types = __esm({
  "src/lib/rnd-workspace-types.ts"() {
    "use strict";
  }
});

// src/lib/rnd-ping.ts
var init_rnd_ping = __esm({
  "src/lib/rnd-ping.ts"() {
    "use strict";
    init_server_only();
    init_next_server();
    init_admin();
    init_rnd_workspace_types();
  }
});

// src/lib/sku-overrides.ts
var cached2;
var init_sku_overrides = __esm({
  "src/lib/sku-overrides.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    cached2 = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().from("sku_spu_overrides").select("sku, spu_code").order("sku").range(a, b)),
      ["sku-overrides", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
  }
});

// src/lib/staff-teams.ts
var init_staff_teams = __esm({
  "src/lib/staff-teams.ts"() {
    "use strict";
    init_server_only();
    init_admin();
  }
});

// src/lib/spu-data.ts
async function loadVideoDetailsLocal(uniq) {
  const out = /* @__PURE__ */ new Map();
  const parts = [];
  for (let i = 0; i < uniq.length; i += 150) parts.push(uniq.slice(i, i + 150));
  for (let i = 0; i < parts.length; i += 6) {
    const res = await Promise.all(parts.slice(i, i + 6).map((c) => sb.social().from("posts").select("id, message, permalink_url, thumbnail_url").in("id", c)));
    for (const { data } of res) for (const p of data ?? []) out.set(String(p.id), { title: String(p.message ?? "").replace(/#[\p{L}\p{N}_]+/gu, "").trim(), url: p.permalink_url ?? null, thumb: p.thumbnail_url ?? null });
  }
  return out;
}
async function loadVideoDetails(ids) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return /* @__PURE__ */ new Map();
  const { nestThin: nestThin2, nestPost: nestPost2 } = await Promise.resolve().then(() => (init_nest(), nest_exports));
  if (nestThin2()) {
    const rec = await nestPost2("/spu/video-details", { ids: uniq });
    return new Map(Object.entries(rec ?? {}));
  }
  return loadVideoDetailsLocal(uniq);
}
async function loadStockFresh() {
  const q = (cols) => fetchAll((a, b) => sb.sales().from("inventory_stock").select(cols).order("sku").order("warehouse").range(a, b));
  for (const cols of ["sku, code, warehouse, stock, incoming, available, start_date", "sku, code, warehouse, stock, incoming, available", "sku, code, warehouse, stock, incoming, start_date", "sku, code, warehouse, stock, incoming"]) {
    try {
      return (await q(cols)).map((r) => ({ ...r, incoming: Number(r.incoming ?? 0), available: r.available === null || r.available === void 0 ? null : Number(r.available), start_date: r.start_date ?? null }));
    } catch {
    }
  }
  return [];
}
var ADS_TAGS, videoChunk, recentVideos, olderVideos, skuSummaryCached, IMG_BASE, ownImagesCached, ownNamesCached, excludedCached, receiptsCached, CATALOG_CHUNK, catalogChunk, stockCached, orderGroupsCached;
var init_spu_data = __esm({
  "src/lib/spu-data.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_db_gate();
    init_read_split();
    init_cache_tags();
    init_sku_overrides();
    init_spu_alias();
    init_data();
    init_name();
    init_staff_teams();
    init_pipeline();
    init_spu_code();
    init_vn_date();
    ADS_TAGS = ["page_id_1659994180936411", "page_HuyK - Trang s\u1EE9c thi\u1EBFt k\u1EBF"].map((t) => t.toLowerCase());
    videoChunk = (revalidate) => unstable_cache(
      async (fromIso, toIso) => {
        try {
          return await splitOnTimeout(Date.parse(fromIso), Date.parse(toIso), 2, async (a, b) => {
            const fast = await heavyRpc(() => sb.sales().rpc("video_posts_chunk", { p_from: new Date(a).toISOString(), p_to: new Date(b).toISOString() }), 2, 2e3);
            if (fast.error) throw fast.error;
            return fast.data;
          });
        } catch (e) {
          if (!isMissingFunction(e)) throw e;
        }
        const rows = await fetchAll((a, b) => sb.social().from("posts").select("id, channel_id, published_at, views, product_codes").in("kind", ["video", "reel"]).neq("product_codes", "{}").gte("published_at", fromIso).lt("published_at", toIso).order("published_at").order("id").range(a, b));
        return rows.map((r) => [r.id, r.channel_id, r.published_at, r.views, r.product_codes]);
      },
      ["spu-video-chunk", `v3-${revalidate}`],
      { tags: [TAG.spuData], revalidate }
    );
    recentVideos = videoChunk(600);
    olderVideos = videoChunk(21600);
    skuSummaryCached = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().rpc("spu_sku_summary").range(a, b)),
      ["spu-sku-summary", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    IMG_BASE = "https://bizweb.dktcdn.net/100/561/898/products/";
    ownImagesCached = unstable_cache(async () => {
      const rows = await fetchAll((a, b) => sb.sales().from("spu_images").select("code, image_url").not("image_url", "is", null).order("code").range(a, b));
      return rows.map((r) => [r.code, r.image_url.startsWith(IMG_BASE) ? r.image_url.slice(IMG_BASE.length) : r.image_url]);
    }, ["spu-own-images", "v2"], { tags: [TAG.spuData], revalidate: 21600 });
    ownNamesCached = unstable_cache(
      async () => (await fetchAll((a, b) => sb.sales().from("spu_images").select("code, name").not("name", "is", null).order("code").range(a, b))).map((r) => [r.code, r.name]),
      ["spu-own-names", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    excludedCached = unstable_cache(
      async () => (await fetchAll((a, b) => sb.sales().from("spu_excluded").select("code").order("code").range(a, b))).map((r) => r.code.toUpperCase()),
      ["spu-excluded", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    receiptsCached = unstable_cache(
      async () => (await fetchAll((a, b) => sb.sales().from("stock_receipts").select("sku, received_on, qty").order("sku").order("received_on", { ascending: false }).range(a, b))).map((r) => [r.sku.toUpperCase(), r.received_on, Number(r.qty)]),
      ["stock-receipts", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    CATALOG_CHUNK = 3e3;
    catalogChunk = unstable_cache(
      async (i) => fetchAll((a, b) => {
        const from = i * CATALOG_CHUNK + a, to = Math.min(i * CATALOG_CHUNK + b, (i + 1) * CATALOG_CHUNK - 1);
        if (from > to) return Promise.resolve({ data: [], error: null });
        return sb.sales().from("catalog").select("code, name, image_url").order("code").range(from, to);
      }),
      ["spu-catalog-chunk", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    stockCached = unstable_cache(async () => loadStockFresh(), ["spu-stock", "v1"], { tags: [TAG.spuData], revalidate: 21600 });
    orderGroupsCached = unstable_cache(
      async (since) => {
        const p_since = `${since}T00:00:00+07:00`;
        const one2 = await heavyRpc(() => sb.sales().rpc("spu_order_groups_json", { p_since }), 3, 2e3);
        if (!one2.error) return one2.data.map(([code, day, staff, tags, status, qty, lines]) => ({ code, day, staff, tags, status, qty, lines }));
        if (!isMissingFunction(one2.error)) throw one2.error;
        return fetchAll((a, b) => sb.sales().rpc("spu_order_groups", { p_since }).range(a, b));
      },
      ["spu-order-groups", "v3"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
  }
});

// src/lib/video-win-data.ts
async function loadFirstDaysLocal(uniq, days) {
  const out = /* @__PURE__ */ new Map();
  const parts = [];
  for (let i = 0; i < uniq.length; i += 2500) parts.push(uniq.slice(i, i + 2500));
  for (let i = 0; i < parts.length; i += 4) {
    const res = await Promise.all(parts.slice(i, i + 4).map((c) => sb.sales().rpc("video_first_days", { p: { ids: c, days } })));
    for (const { data, error } of res) {
      if (error || !Array.isArray(data)) continue;
      for (const r of data) out.set(String(r.id), { views: Number(r.views) || 0, viewers: Number(r.viewers) || 0, exact: !!r.exact, unknown: !!r.unknown });
    }
  }
  return out;
}
async function loadFirstDays(ids, days) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return /* @__PURE__ */ new Map();
  const { nestThin: nestThin2, nestPost: nestPost2 } = await Promise.resolve().then(() => (init_nest(), nest_exports));
  if (nestThin2()) {
    const rec = await nestPost2("/spu/video-first-days", { ids: uniq, days });
    return new Map(Object.entries(rec ?? {}));
  }
  return loadFirstDaysLocal(uniq, days);
}
var init_video_win_data = __esm({
  "src/lib/video-win-data.ts"() {
    "use strict";
    init_server_only();
    init_admin();
  }
});

// src/lib/meta/metrics.ts
var init_metrics = __esm({
  "src/lib/meta/metrics.ts"() {
    "use strict";
  }
});

// src/lib/platforms.ts
var init_platforms = __esm({
  "src/lib/platforms.ts"() {
    "use strict";
  }
});

// src/lib/system-log.ts
var init_system_log = __esm({
  "src/lib/system-log.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_session_worker();
  }
});

// src/lib/sync/api-videos.ts
var BASE;
var init_api_videos = __esm({
  "src/lib/sync/api-videos.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_system_log();
    init_vn_date();
    BASE = (process.env.VIDEOS_API_URL ?? "https://channel-traffic.fastapicloud.dev").replace(/\/$/, "");
  }
});

// src/lib/eval/views-window.ts
var init_views_window = __esm({
  "src/lib/eval/views-window.ts"() {
    "use strict";
  }
});

// src/lib/post-views.ts
var init_post_views = __esm({
  "src/lib/post-views.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_views_window();
    init_vn_date();
  }
});

// src/lib/eval/rules.ts
var init_rules = __esm({
  "src/lib/eval/rules.ts"() {
    "use strict";
    init_tags();
  }
});

// src/lib/eval/engine.ts
var init_engine = __esm({
  "src/lib/eval/engine.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_paging();
    init_daily_sales();
    init_post_views();
    init_views_window();
    init_rules();
    init_pipeline_constants();
    init_tags();
    init_code_links();
    init_spu_rules();
    init_pipeline();
    init_rnd_options();
    init_vn_date();
  }
});

// src/lib/rnd-code-stats.ts
var init_rnd_code_stats = __esm({
  "src/lib/rnd-code-stats.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_paging();
  }
});

// src/lib/rnd-constants.ts
var RND_BUCKET;
var init_rnd_constants = __esm({
  "src/lib/rnd-constants.ts"() {
    "use strict";
    RND_BUCKET = "rnd-images";
  }
});

// src/lib/media.ts
var import_cloudinary;
var init_media = __esm({
  "src/lib/media.ts"() {
    "use strict";
    init_server_only();
    import_cloudinary = require("cloudinary");
    init_admin();
    init_rnd_constants();
  }
});

// src/lib/rnd.ts
var SIGN_TTL, REUSE_MS, THUMB, sharedThumb;
var init_rnd = __esm({
  "src/lib/rnd.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_daily_sales();
    init_rnd_code_stats();
    init_session_worker();
    init_media();
    init_rnd_constants();
    init_pipeline_constants();
    init_code_links();
    init_spu_rules();
    init_rules();
    init_kpi_constants();
    init_vn_date();
    init_rnd_constants();
    SIGN_TTL = 6 * 3600;
    REUSE_MS = 5 * 36e5;
    THUMB = { width: 360, height: 360, resize: "cover", quality: 70 };
    sharedThumb = unstable_cache(async (path) => {
      const { data } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrl(path, SIGN_TTL, { transform: THUMB });
      return data?.signedUrl ?? null;
    }, ["rnd-thumb-v1"], { revalidate: REUSE_MS / 1e3 });
  }
});

// src/lib/rnd-metrics.ts
var init_rnd_metrics = __esm({
  "src/lib/rnd-metrics.ts"() {
    "use strict";
    init_admin();
    init_rnd();
  }
});

// src/lib/sales-api.ts
var init_sales_api = __esm({
  "src/lib/sales-api.ts"() {
    "use strict";
    init_server_only();
  }
});

// src/lib/tiktok/api.ts
var init_api = __esm({
  "src/lib/tiktok/api.ts"() {
    "use strict";
    init_server_only();
  }
});

// src/lib/tiktok/delta.ts
var init_delta = __esm({
  "src/lib/tiktok/delta.ts"() {
    "use strict";
  }
});

// src/lib/sync/snapshots.ts
var init_snapshots = __esm({
  "src/lib/sync/snapshots.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_vn_date();
  }
});

// src/lib/sync/tiktok.ts
var init_tiktok = __esm({
  "src/lib/sync/tiktok.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_api();
    init_delta();
    init_snapshots();
    init_vn_date();
  }
});

// src/lib/youtube/api.ts
var init_api2 = __esm({
  "src/lib/youtube/api.ts"() {
    "use strict";
    init_server_only();
  }
});

// src/lib/sync/youtube.ts
var init_youtube = __esm({
  "src/lib/sync/youtube.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_api2();
    init_delta();
    init_snapshots();
    init_vn_date();
  }
});

// src/lib/sync/index.ts
async function setupChannels(userToken, source = "user") {
  const pages = await graphAll("me/accounts", {
    fields: "id,name,access_token,followers_count,instagram_business_account{id,username,name}",
    access_token: userToken
  });
  const seen = { token_source: source, last_seen_at: (/* @__PURE__ */ new Date()).toISOString() };
  const fb = pages.map((p) => ({ id: p.id, platform: "facebook", name: p.name, followers_count: p.followers_count ?? null, ...seen }));
  const ig = pages.filter((p) => p.instagram_business_account).map((p) => ({
    id: p.instagram_business_account.id,
    platform: "instagram",
    name: p.instagram_business_account.name ?? p.instagram_business_account.username ?? p.name,
    username: p.instagram_business_account.username ?? null,
    parent_id: p.id,
    ...seen
  }));
  const upsert = async (rows) => {
    let { error } = await sb.social().from("channels").upsert(rows);
    if (error?.code === "PGRST204") {
      ({ error } = await sb.social().from("channels").upsert(rows.map(({ token_source, last_seen_at, ...r }) => (void token_source, void last_seen_at, r))));
    }
    if (error) throw error;
  };
  await upsert(fb);
  if (ig.length) await upsert(ig);
  bust(TAG.channels);
  for (const p of pages) {
    const { error: tErr } = await sb.social().rpc("save_channel_token", { p_channel_id: p.id, p_token: p.access_token });
    if (tErr) throw tErr;
    if (p.instagram_business_account) {
      await sb.social().rpc("save_channel_token", { p_channel_id: p.instagram_business_account.id, p_token: p.access_token });
    }
  }
  return [...fb, ...ig].map(({ id, platform, name }) => ({ id, platform, name }));
}
var SYNC_LOCK_TTL_MS, EVAL_LOCK_TTL_MS;
var init_sync = __esm({
  "src/lib/sync/index.ts"() {
    "use strict";
    init_server_only();
    init_code_links();
    init_graph();
    init_tags();
    init_metrics();
    init_platforms();
    init_admin();
    init_paging();
    init_api_videos();
    init_engine();
    init_token();
    init_cache_tags();
    init_rnd_ping();
    init_system_log();
    init_rnd_metrics();
    init_sales_api();
    init_tiktok();
    init_youtube();
    init_snapshots();
    SYNC_LOCK_TTL_MS = 6 * 6e4;
    EVAL_LOCK_TTL_MS = 6 * 6e4;
  }
});

// packages/ncptsp-core/entries/extra-pages.handlers.ts
var extra_pages_handlers_exports = {};
__export(extra_pages_handlers_exports, {
  TOKEN_LABELS: () => TOKEN_LABELS,
  getSalesByChannel: () => getSalesByChannel,
  loadFirstDays: () => loadFirstDays,
  loadVideoDetails: () => loadVideoDetails,
  localAccountPage: () => localAccountPage,
  localMetaAdminPage: () => localMetaAdminPage,
  localPostsPage: () => localPostsPage,
  localRegisterTeams: () => localRegisterTeams,
  localRndTabsPage: () => localRndTabsPage,
  localShellPage: () => localShellPage,
  localTestResultsPage: () => localTestResultsPage,
  localUsersPage: () => localUsersPage,
  metaTokens: () => metaTokens,
  saveTiktokChannel: () => saveTiktokChannel,
  setupChannels: () => setupChannels,
  takeRndSource: () => takeRndSource
});
module.exports = __toCommonJS(extra_pages_handlers_exports);

// src/lib/posts-page.ts
init_server_only();
init_spu_rules();
init_spu_alias();
init_data();
init_pipeline();

// src/lib/post-trends.ts
init_server_only();
init_admin();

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

// src/lib/team-scope.ts
init_server_only();
init_admin();
init_data();
var limitAccounts = (accounts, scope) => scope.limited ? accounts.filter((a) => scope.channelIds.includes(a.id)) : accounts;

// src/lib/posts-page.ts
var POSTS_PAGE_SIZE = 24;
var POST_SORTS = {
  views: "L\u01B0\u1EE3t xem",
  viewers: "Ng\u01B0\u1EDDi xem",
  video_views: "Xem video",
  clicks: "L\u01B0\u1EE3t nh\u1EA5p",
  reactions: "C\u1EA3m x\xFAc",
  comments: "B\xECnh lu\u1EADn"
};
var POST_SKU_FILTERS = { all: "T\u1EA5t c\u1EA3", with: "\u0110\xE3 g\u1EAFn m\xE3 SP", without: "Ch\u01B0a g\u1EAFn m\xE3", unknown: "M\xE3 ch\u01B0a khai b\xE1o" };
async function localPostsPage(_user, sp) {
  const scope = { limited: false, teamId: _user.team_id, teamName: null, channelIds: [] };
  const f = parseFilters(sp);
  const sort = sp.sort && sp.sort in POST_SORTS ? sp.sort : "views";
  const sku = sp.sku && sp.sku in POST_SKU_FILTERS ? sp.sku : "all";
  const kind = sp.kind === "video" ? "video" : "all";
  const minv = ["1000", "5000", "10000", "win"].includes(sp.minv ?? "") ? sp.minv : "all";
  const viewFilter = minv === "all" ? void 0 : minv === "win" ? await loadVideoWinRules() : Number(minv);
  const spu = sp.spu && /^[A-Za-z]{1,4}\d{3,}$/.test(sp.spu) ? sp.spu.toUpperCase() : null;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const teams = await getTeams(true);
  const accounts = limitByTeams(limitAccounts((await getAccounts()).filter((a) => a.platform === "facebook" || a.platform === "tiktok"), scope), f);
  const picked = scopePageIds(f, accounts.map((a) => a.id));
  const shown = picked ? accounts.filter((a) => picked.includes(a.id)) : accounts;
  const wantPage = Math.max(1, Math.floor(Number(sp.page || 1)) || 1);
  const ids = shown.map((a) => a.id);
  const spuCodes = spu ? [spu, ...oldCodesOf(await loadSpuAliases(), spu)] : void 0;
  let res = ids.length ? await getPostsPageCached(ids, f.from, f.to, sort, wantPage, POSTS_PAGE_SIZE, sku, kind, spuCodes, viewFilter, q) : { posts: [], total: 0 };
  const pages = Math.max(1, Math.ceil(res.total / POSTS_PAGE_SIZE));
  const page = Math.min(wantPage, pages);
  if (page !== wantPage && ids.length) {
    res = await getPostsPageCached(ids, f.from, f.to, sort, page, POSTS_PAGE_SIZE, sku, kind, spuCodes, viewFilter, q);
  }
  const { posts, total } = res;
  const [products, trendMap] = await Promise.all([
    getProductInfo(posts.flatMap((p) => p.product_codes)),
    postTrends(posts.map((p) => p.id))
  ]);
  const trends = {};
  for (const [id, t] of trendMap) trends[id] = t;
  return { filters: f, sort, sku, kind, minv, spu, q, teams, accounts, posts, total, page, pages, products, trends };
}

// src/lib/users-page.ts
init_server_only();
init_pipeline();
init_roles();
init_admin();
async function localUsersPage(user) {
  const [{ data: profiles, error }, teams] = await Promise.all([
    sb.core().from("profiles").select("*").order("created_at"),
    getTeams()
  ]);
  if (error) throw error;
  return {
    meId: user.id,
    teams,
    users: (profiles ?? []).map((p) => ({
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      role: normalizeRole(p.role),
      is_active: !!p.is_active,
      approved_at: p.approved_at ?? null,
      team_id: p.team_id ?? null,
      team2_id: p.team2_id ?? null,
      is_team_lead: !!p.is_team_lead,
      created_at: p.created_at,
      last_login_at: p.last_login_at ?? null
    }))
  };
}

// src/lib/account-page.ts
init_server_only();
init_pipeline();
init_session_worker();
init_admin();
var dt = (iso) => iso ? new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "\u2014";
async function localAccountPage(user) {
  const [teams, { data: profile }] = await Promise.all([
    getTeams(),
    sb.core().from("profiles").select("created_at, last_login_at").eq("id", user.id).maybeSingle()
  ]);
  const team = user.team_id ? teams.find((t) => t.id === user.team_id)?.name ?? null : null;
  return {
    fullName: user.full_name,
    rows: [
      { label: "Email", value: user.email },
      { label: "Vai tr\xF2", value: roleLabel(user.role, team) },
      { label: "Team", value: team ? `${team}${user.is_team_lead ? " \xB7 tr\u01B0\u1EDFng team" : ""}` : "Ch\u01B0a c\xF3 team" },
      { label: "Tham gia", value: dt(profile?.created_at) },
      { label: "\u0110\u0103ng nh\u1EADp g\u1EA7n nh\u1EA5t", value: dt(profile?.last_login_at) }
    ]
  };
}

// src/lib/shell-page.ts
init_server_only();

// src/lib/api-stale.ts
init_server_only();
init_next_cache();
init_admin();
init_cache_tags();
var loadApiStale = unstable_cache(async () => {
  const { data } = await sb.core().from("settings").select("value").eq("key", "api_stale_channels").maybeSingle();
  const v = data?.value;
  if (!v?.channels?.length || Date.now() - Date.parse(v.at) > 3 * 864e5) return null;
  return v;
}, ["api-stale", "v1"], { tags: [TAG.sync], revalidate: 600 });

// src/lib/shell-page.ts
init_data();
init_token();
init_pipeline();
init_admin();

// src/lib/tasks-data.ts
init_server_only();
init_pipeline();
init_nest();
function tasksTotal(groups) {
  return groups.reduce((n, g) => n + (g.passive ? 0 : g.items.length), 0);
}
async function localTasks(user) {
  const groups = await myQueue(user);
  return { groups, total: tasksTotal(groups) };
}

// src/lib/shell-page.ts
async function localShellPage(user) {
  const [logs, accounts, tokens, allTeams2, apiStale, tasks] = await Promise.all([
    getLatestSyncLogs(),
    getAccounts(),
    tokenStatuses(),
    getTeams(),
    loadApiStale().catch(() => null),
    localTasks(user).then((d) => d.total).catch(() => 0)
  ]);
  const base = () => sb.rnd().from("handoffs").select("*", { count: "exact", head: true }).eq("status", "pending");
  const hand = user.role === "admin" || !user.team_id ? await base() : await (async () => {
    const r = await base().eq("team_id", user.team_id);
    return r.error ? base() : r;
  })();
  return {
    logs,
    accounts,
    tokens: tokens.map((t) => ({ ...t, expiresAt: t.expiresAt ? t.expiresAt.toISOString() : null })),
    teams: allTeams2,
    apiStale,
    badges: { tasks, saobien: hand.count ?? 0 }
  };
}

// src/lib/rnd-tabs-page.ts
init_server_only();
init_admin();
async function localRndTabsPage(_user) {
  const head = { count: "exact", head: true };
  const reached = (stages) => sb.rnd().from("products").select("*", head).in("stage", stages);
  const [col, ap, d, m, t, w, c] = await Promise.all([
    reached(["p0", "p1", "p2", "p3", "p4", "p5", "p6"]),
    reached(["p1", "p2", "p3", "p4", "p5", "p6"]),
    sb.rnd().from("design_tasks").select("*", head),
    reached(["p3", "p4", "p5", "p6"]),
    reached(["p4", "p5", "p6"]),
    reached(["p5", "p6"]),
    reached(["p6"])
  ]);
  return {
    counts: {
      "/rnd": col.count ?? 0,
      "/rnd/approved": ap.count ?? 0,
      "/rnd/design-3d": d.count ?? 0,
      "/rnd/orders": 0,
      "/rnd/media": m.count ?? 0,
      "/rnd/traffic": t.count ?? 0,
      "/rnd/win": w.count ?? 0,
      "/rnd/commercial": c.count ?? 0
    }
  };
}

// src/lib/register-page.ts
init_server_only();
init_pipeline();
async function localRegisterTeams() {
  const teams = await getTeams(true);
  return { teams: teams.map((t) => ({ id: t.id, name: t.name })) };
}

// src/lib/rnd-source.ts
init_server_only();

// src/lib/rnd-flow.ts
init_server_only();
init_rnd_ping();
init_next_cache();
init_admin();
init_session_worker();
init_pipeline_constants();
init_rnd_options();
init_pipeline();

// src/lib/commercial-eval.ts
init_server_only();
init_admin();
init_daily_sales();
init_tags();
init_rnd_options();
init_pipeline();
init_code_links();
init_vn_date();

// src/lib/rnd-flow.ts
init_vn_date();
async function logEvent(productId, actorId, action, changes = null) {
  await sb.rnd().from("product_events").insert({ product_id: productId, actor_id: actorId, action, changes });
}

// src/lib/rnd-source.ts
init_admin();
async function takeRndSource(user, productId) {
  if (!/^[0-9a-f-]{36}$/i.test(productId)) throw new Error("M\xE3 s\u1EA3n ph\u1EA9m kh\xF4ng h\u1EE3p l\u1EC7");
  const { data: p } = await sb.rnd().from("products").select("id, source_url").eq("id", productId).maybeSingle();
  const url = p?.source_url?.trim();
  if (!url || !/^https?:\/\//i.test(url)) throw new Error("S\u1EA3n ph\u1EA9m n\xE0y ch\u01B0a c\xF3 link source");
  await logEvent(productId, user.id, "source_taken", { team: [null, user.team_id] });
  return { url };
}

// src/lib/meta-admin-page.ts
init_server_only();
init_data();
init_token();
init_pipeline();
init_admin();
async function localMetaAdminPage(_user) {
  const [tokens, logs, { data: tokenRows }, teams] = await Promise.all([
    tokenStatuses(),
    getLatestSyncLogs(),
    sb.social().rpc("channel_tokens"),
    getTeams(true)
  ]);
  let migrated = true;
  let channels;
  const full = await sb.social().from("channels").select("id, platform, name, token_source, last_seen_at, team_id").eq("is_active", true).order("platform").order("name");
  if (full.error) {
    migrated = false;
    const basic = await sb.social().from("channels").select("id, platform, name").eq("is_active", true).order("platform").order("name");
    if (basic.error) throw basic.error;
    channels = basic.data;
  } else channels = full.data;
  return {
    tokens: tokens.map((t) => ({ ...t, expiresAt: t.expiresAt ? t.expiresAt.toISOString() : null })),
    logs,
    tokenChannelIds: (tokenRows ?? []).map((t) => t.channel_id),
    migrated,
    channels,
    teams
  };
}

// src/lib/test-results-page.ts
init_server_only();

// src/lib/eval/data.ts
init_server_only();
init_admin();
init_paging();
async function listEvaluations(opts = {}) {
  let q = sb.rnd().from("evaluations").select("*, product:products(*)");
  if (opts.age) q = q.eq("age", opts.age);
  if (opts.from) q = q.gte("first_post_date", opts.from);
  if (opts.to) q = q.lte("first_post_date", opts.to);
  if (opts.testOnly) q = q.like("code", "T%");
  const [{ data, error }, { data: decided, error: dErr }] = await Promise.all([
    q.order("first_post_date", { ascending: false }),
    sb.rnd().from("current_decisions").select("product_id, result")
  ]);
  if (error) throw error;
  if (dErr) throw dErr;
  const confirmedOf = new Map((decided ?? []).map((d) => [d.product_id, d.result]));
  return data.map((e) => {
    const c = e.product_id ? confirmedOf.get(e.product_id) : void 0;
    return c ? { ...e, result: c, confirmed: true, product: e.product ? { ...e.product, confirmed_result: c } : e.product } : { ...e, confirmed: false };
  });
}

// src/lib/test-results-page.ts
init_data();
init_pipeline();
init_admin();
async function localTestResultsPage(_user, _sp) {
  const [allEvals, accounts, teams, { data: people }] = await Promise.all([
    listEvaluations({ testOnly: true }),
    getAccounts(),
    getTeams(true),
    sb.core().from("profiles").select("id, team_id")
  ]);
  return {
    allEvals,
    accounts,
    teams,
    people: (people ?? []).map((p) => ({ id: p.id, team_id: p.team_id ?? null }))
  };
}

// src/lib/tiktok-mut.ts
init_server_only();
init_cache_tags();
init_admin();
async function saveTiktokChannel(_user, input) {
  const { data: existing } = await sb.social().from("channels").select("team_id").eq("id", input.channelId).maybeSingle();
  if (existing?.team_id && existing.team_id !== input.teamId) {
    return { ok: false, error: "T\xE0i kho\u1EA3n TikTok n\xE0y \u0111ang thu\u1ED9c team kh\xE1c" };
  }
  const { error: cErr } = await sb.social().from("channels").upsert({
    id: input.channelId,
    platform: "tiktok",
    name: input.displayName,
    followers_count: input.followerCount,
    team_id: input.teamId,
    is_active: true,
    token_source: "user",
    last_seen_at: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (cErr) return { ok: false, error: cErr.message };
  const { error: tErr } = await sb.social().rpc("save_tiktok_token", {
    p_channel_id: input.channelId,
    p_open_id: input.openId,
    p_access: input.access,
    p_refresh: input.refresh,
    p_access_exp: new Date(Date.now() + input.expiresIn * 1e3).toISOString(),
    p_refresh_exp: new Date(Date.now() + input.refreshExpiresIn * 1e3).toISOString(),
    p_scope: input.scope
  });
  if (tErr) return { ok: false, error: tErr.message };
  bust(TAG.channels);
  return { ok: true, name: input.displayName };
}

// packages/ncptsp-core/entries/extra-pages.handlers.ts
init_data();
init_spu_data();
init_video_win_data();
init_sync();
init_token();
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  TOKEN_LABELS,
  getSalesByChannel,
  loadFirstDays,
  loadVideoDetails,
  localAccountPage,
  localMetaAdminPage,
  localPostsPage,
  localRegisterTeams,
  localRndTabsPage,
  localShellPage,
  localTestResultsPage,
  localUsersPage,
  metaTokens,
  saveTiktokChannel,
  setupChannels,
  takeRndSource
});
//# sourceMappingURL=extra-pages-bundle.cjs.map
