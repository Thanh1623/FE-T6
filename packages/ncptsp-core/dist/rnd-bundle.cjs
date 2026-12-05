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
async function fetchAllByKey(build, keyOf2, fallback) {
  const out = [];
  let after = null;
  for (; ; ) {
    const cur = after;
    const res = await withRetry(() => build(cur, PAGE));
    if (res.error) throw res.error;
    const rows = res.data ?? [];
    if (rows.length < PAGE) {
      out.push(...rows);
      return out;
    }
    const lastKey = keyOf2(rows[rows.length - 1]);
    let keep = rows.length;
    while (keep > 0 && keyOf2(rows[keep - 1]) === lastKey) keep--;
    if (keep === 0) return fallback();
    for (let i = 0; i < keep; i++) out.push(rows[i]);
    after = keyOf2(rows[keep - 1]);
  }
}
async function inChunks(keys, read, size = 200) {
  const out = [];
  for (let i = 0; i < keys.length; i += size * 4) {
    const parts = Array.from({ length: 4 }, (_, k) => keys.slice(i + k * size, i + (k + 1) * size)).filter((c) => c.length);
    for (const { data, error } of await Promise.all(parts.map((c) => withRetry(() => read(c))))) {
      if (error) throw error;
      out.push(...data ?? []);
    }
  }
  return out;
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
function supabaseOrders() {
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next kh\xF4ng d\xF9ng ORDERS_SUPABASE_SECRET_KEY \u2014 g\u1ECDi nh\u1EA7m fallback");
  }
  return (0, import_supabase_js.createClient)(process.env.ORDERS_SUPABASE_URL, process.env.ORDERS_SUPABASE_SECRET_KEY, {
    auth: { persistSession: false }
  });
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

// src/lib/cache-tags.ts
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
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS2) + 1;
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
    const cached6 = catalogCache.get(c);
    if (cached6) out[c] = cached6;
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
var DAY_MS2, CHANNELS, one, isDate, limitByTeams, getAccounts, getPostsPageCached, catalogCache, getLatestSyncLogs;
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
    DAY_MS2 = 864e5;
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
function parseTestCode(code) {
  const c = code.toUpperCase();
  let m = c.match(/^T([1-9])(\d{4,})$/);
  if (m) return { cat: m[1], num: parseInt(m[2], 10), legacy: false };
  m = c.match(/^T([A-Z]{1,2})(\d+)$/);
  if (m) return { cat: LEGACY_LETTER[m[1]] ?? m[1], num: parseInt(m[2], 10), legacy: true };
  return null;
}
var TEST_SHAPE, isTestCode, TEST_CATEGORY_NAMES, LEGACY_LETTER, isSystemTestCode;
var init_tags = __esm({
  "src/lib/tags.ts"() {
    "use strict";
    TEST_SHAPE = /^t(?:[1-9][0-9]{4,}|[a-z]{1,2}[0-9]+)$/;
    isTestCode = (code) => TEST_SHAPE.test(code.toLowerCase());
    TEST_CATEGORY_NAMES = {
      1: "Nh\u1EABn test",
      2: "L\u1EAFc tay test",
      3: "D\xE2y chuy\u1EC1n test",
      4: "B\xF4ng tai test",
      5: "Ki\u1EC1ng test",
      6: "M\u1EB7t d\xE2y test",
      7: "V\xF2ng test",
      8: "C\xE0i \xE1o test",
      9: "Set test"
    };
    LEGACY_LETTER = { N: "1", L: "2", D: "3", B: "4", K: "5", M: "6", V: "7", C: "8", S: "9" };
    isSystemTestCode = (code, createdBy) => !!createdBy && isTestCode(code);
  }
});

// src/lib/roles.ts
var ROLE_LABELS, ROLES, normalizeRole;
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
    normalizeRole = (r) => r === "saobien" ? "rnd" : r;
  }
});

// packages/ncptsp-core/shim/session-worker.ts
async function profileNames(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return /* @__PURE__ */ new Map();
  const { data } = await sb.core().from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name]));
}
var import_node_async_hooks, mutUserAls, canSeeProfit, inTeam, canApprove, isRndEditor;
var init_session_worker = __esm({
  "packages/ncptsp-core/shim/session-worker.ts"() {
    "use strict";
    import_node_async_hooks = require("node:async_hooks");
    init_admin();
    init_roles();
    mutUserAls = new import_node_async_hooks.AsyncLocalStorage();
    canSeeProfit = (u) => u.role === "admin";
    inTeam = (u, teamId) => !!teamId && (teamId === u.team_id || teamId === u.team2_id);
    canApprove = (u, productTeamId) => u.role === "admin" || u.is_team_lead && (!productTeamId || inTeam(u, productTeamId));
    isRndEditor = (u) => u.role === "admin" || u.role === "rnd";
  }
});

// src/lib/spu-code.ts
function isNonProduct(name, code) {
  if (/TRUNGGIAN/i.test(code)) return true;
  const t = fold(String(name ?? "")).replace(/^(\s*[\(\[][^\)\]]*[\)\]])+\s*/, "").trim();
  return NON_PRODUCT_NAME.test(t) || /^hop(\s|$)/.test(t);
}
function groupOfProduct(name, code) {
  const t = fold(String(name ?? "")).replace(/^(\s*[\(\[][^\)\]]*[\)\]])+\s*/, "");
  let best = null;
  for (const [re, g] of KEYWORDS) {
    const m = re.exec(t);
    if (m && (best === null || m.index < best.at)) best = { at: m.index, g };
  }
  if (best) return best.g;
  return PREFIX_GROUP.find(([re]) => re.test(code))?.[1] ?? "Kh\xE1c";
}
var spuOf, fold, KEYWORDS, PREFIX_GROUP, NON_PRODUCT_NAME;
var init_spu_code = __esm({
  "src/lib/spu-code.ts"() {
    "use strict";
    spuOf = (sku) => String(sku ?? "").replace(/^#/, "").trim().toUpperCase().split("-")[0].trim();
    fold = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
    KEYWORDS = [
      [/(^|\s)(set|combo|bo trang suc)(\s|$)/, "Set"],
      [/day chuyen/, "D\xE2y chuy\u1EC1n"],
      [/nhan/, "Nh\u1EABn"],
      [/lac tay|lac chan/, "L\u1EAFc tay"],
      [/vong co/, "Ki\u1EC1ng"],
      [/vong tay|vong chan|vong dau|(^|\s)vong(\s|$)/, "V\xF2ng tay"],
      [/bong tai|khuyen tai|hoa tai/, "B\xF4ng tai"],
      [/kieng/, "Ki\u1EC1ng"],
      [/mat day|mat chuyen/, "M\u1EB7t d\xE2y"]
    ];
    PREFIX_GROUP = [
      [/^N[0-9]/, "Nh\u1EABn"],
      [/^NM[0-9]/, "Nh\u1EABn"],
      [/^NT[0-9]/, "Nh\u1EABn"],
      [/^D[0-9]/, "D\xE2y chuy\u1EC1n"],
      [/^DT[0-9]/, "D\xE2y chuy\u1EC1n"],
      [/^L[0-9]/, "L\u1EAFc tay"],
      [/^LT[0-9]/, "L\u1EAFc tay"],
      [/^B[0-9]/, "B\xF4ng tai"],
      [/^BT[0-9]/, "B\xF4ng tai"],
      [/^K[0-9]/, "Ki\u1EC1ng"],
      [/^M[0-9]/, "M\u1EB7t d\xE2y"],
      [/^V[0-9]/, "V\xF2ng tay"],
      [/^S[0-9]/, "Set"]
    ];
    NON_PRODUCT_NAME = /nuoc rua bac|khan lau bac|bo do ni|cong cu|dung cu|giay dam bao|trung gian|(^|\s)danh sang(\s|$)/;
  }
});

// src/lib/code-links.ts
async function loadCodeLinks() {
  const { data, error } = await sb.rnd().from("product_code_links").select("id, product_id, test_code, sku_code, launch_date, note, created_at").order("created_at");
  if (error) return [];
  return data ?? [];
}
async function lifecycleOf(link) {
  const codes = [link.test_code, link.sku_code];
  const [{ data: posts }, sales] = await Promise.all([
    sb.social().from("posts").select("id, published_at, kind, views, viewers, reactions, clicks").overlaps("product_codes", codes).limit(2e3),
    loadDailySales({ codes: [link.sku_code], from: link.launch_date })
    // file đơn hàng đã nhập + số đồng bộ cho ngày ngoài khoảng file
  ]);
  const test = emptyPhase(), com = { ...emptyPhase(), qtySold: 0, qtyReturned: 0 };
  for (const p of posts ?? []) {
    const t = vnDate(p.published_at) < link.launch_date ? test : com;
    t.posts += 1;
    if (p.kind === "video" || p.kind === "reel") t.videos += 1;
    t.views += Number(p.views ?? 0);
    t.viewers += Number(p.viewers ?? 0);
    t.reactions += Number(p.reactions ?? 0);
    t.clicks += Number(p.clicks ?? 0);
  }
  for (const r of sales) {
    com.qtySold += r.qty_sold;
    com.qtyReturned += r.qty_returned;
  }
  return { link, test, commercial: com };
}
var vnDate, emptyPhase;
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
    vnDate = (iso) => VN_DAY_FMT.format(new Date(iso));
    emptyPhase = () => ({ posts: 0, videos: 0, views: 0, viewers: 0, reactions: 0, clicks: 0 });
  }
});

// src/lib/rnd-options.ts
var CYCLE, o, DEFAULT_OPTIONS, DRAFT_ORDER, PLACED_ORDER, normOrderStatus, draftStatuses, flagged;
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
    DRAFT_ORDER = "Ch\u01B0a \u0111\u1EB7t";
    PLACED_ORDER = "\u0110\xE3 \u0111\u1EB7t h\xE0ng";
    normOrderStatus = (s) => s === "\u0110\u1EB7t h\xE0ng" ? DRAFT_ORDER : s === "Ch\u1ED1t \u0111\xFAc" ? PLACED_ORDER : s === "Ho\xE0n th\xE0nh" ? "Ho\xE0n th\xE0nh m\u1EABu" : s;
    draftStatuses = (opts) => {
      const d = flagged(opts, "draft");
      return d.length ? d : [DRAFT_ORDER];
    };
    flagged = (opts, flag) => opts.filter((x) => x.flag === flag).map((x) => x.value);
  }
});

// src/lib/pipeline-constants.ts
var STAGES, RND_TEAM_NAME, CRAFT_VIDEO_TYPE, isCraftOnly, stageIndex, trafficFrom, PRODUCT_GROUPS, APPROVAL_OPTS, APPROVAL_FROM_LABEL, APPROVAL_TO_LABEL, PHASE_OPTS, DRAW_OPTS, drawLabel, REVIEW_OPTS, MEDIA_STATUS_OPTS, RESULT_OPTS, RESULT_TO, COMMERCIAL_YES, COMMERCIAL_NO, COMMERCIAL_OPTS, GROUP_OPTS, canDeleteProduct;
var init_pipeline_constants = __esm({
  "src/lib/pipeline-constants.ts"() {
    "use strict";
    init_vn_date();
    STAGES = ["p0", "p1", "p2", "p3", "p4", "p5", "p6"];
    RND_TEAM_NAME = "PT S\u1EA3n Ph\u1EA9m";
    CRAFT_VIDEO_TYPE = "Quay ch\u1EBF t\xE1c";
    isCraftOnly = (t) => !!t && t.split(/\s*,\s*/).every((x) => x === CRAFT_VIDEO_TYPE);
    stageIndex = (s) => STAGES.indexOf(s);
    trafficFrom = (p) => p.stage && p.created_at ? VN_DAY_FMT.format(new Date(p.created_at)) : null;
    PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
    APPROVAL_OPTS = [
      { value: "B\u1EA3n nh\xE1p", color: 18 },
      { value: "Ch\u1EDD duy\u1EC7t", color: 3 },
      { value: "\u0110\xE3 duy\u1EC7t", color: 2 },
      { value: "T\u1EEB ch\u1ED1i", color: 5 }
    ];
    APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
    APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
    PHASE_OPTS = [
      { value: "P0 \xB7 Danh s\xE1ch s\u01B0u t\u1EA7m", color: 18 },
      { value: "P1 \xB7 Ch\u1EDD s\u1EA3n xu\u1EA5t", color: 3 },
      { value: "P2 \xB7 \u0110ang v\u1EBD 3D", color: 11 },
      { value: "P2 \xB7 Ch\u1EDD \u0111\u1EB7t h\xE0ng", color: 5 },
      { value: "P2 \xB7 \u0110ang s\u1EA3n xu\u1EA5t", color: 4 },
      { value: "P3 \xB7 Ch\u01B0a quay source", color: 6 },
      { value: "P3 \xB7 \u0110\xE3 quay", color: 7 },
      { value: "P4 \xB7 Ch\u01B0a l\xEAn video", color: 14 },
      { value: "P4 \xB7 \u0110\xE3 l\xEAn video", color: 1 },
      { value: "P5 \xB7 Win", color: 2 },
      { value: "P6 \xB7 Th\u01B0\u01A1ng m\u1EA1i ho\xE1", color: 15 },
      { value: "\u0110\xE3 h\u1EE7y", color: 8 }
    ];
    DRAW_OPTS = [{ value: "Ch\u01B0a v\u1EBD", color: 18 }, { value: "\u0110ang v\u1EBD", color: 12 }, { value: "\u0110\xE3 v\u1EBD", color: 4 }, { value: "Ho\xE0n th\xE0nh", color: 1 }];
    drawLabel = (status) => status === "todo" ? "Ch\u01B0a v\u1EBD" : status === "doing" || status === "redo" ? "\u0110ang v\u1EBD" : status === "review" ? "\u0110\xE3 v\u1EBD" : "Ho\xE0n th\xE0nh";
    REVIEW_OPTS = [{ value: "Ch\u1EDD duy\u1EC7t", color: 3 }, { value: "\u0110\u1EA1t", color: 2 }, { value: "S\u1EEDa l\u1EA1i", color: 5 }];
    MEDIA_STATUS_OPTS = [{ value: "Ch\u1EDD x\u1EED l\xFD", color: 18 }, { value: "\u0110ang quay", color: 12 }, { value: "Ho\xE0n th\xE0nh", color: 1 }];
    RESULT_OPTS = [
      { value: "WIN", color: 2 },
      { value: "WIN TRAFFIC", color: 1 },
      { value: "FAIL", color: 5 },
      { value: "\u0110ang test", color: 17 }
    ];
    RESULT_TO = { win: "WIN", win_traffic: "WIN TRAFFIC", win_sp: "WIN SP", fail: "FAIL", testing: "\u0110ang test" };
    COMMERCIAL_YES = "Th\u01B0\u01A1ng m\u1EA1i ho\xE1";
    COMMERCIAL_NO = "Kh\xF4ng th\u01B0\u01A1ng m\u1EA1i ho\xE1";
    COMMERCIAL_OPTS = [{ value: COMMERCIAL_YES, color: 2 }, { value: COMMERCIAL_NO, color: 5 }];
    GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));
    canDeleteProduct = (u, p) => u.role === "admin" || p.stage === "p0" && (u.role === "rnd" || p.created_by === u.id);
  }
});

// src/lib/pipeline.ts
async function getTeams(activeOnly = false) {
  const all = await allTeams();
  return activeOnly ? all.filter((t) => t.is_active) : all;
}
async function listPipeline(f = {}) {
  const eqs = {};
  if (f.team) eqs.team_id = f.team;
  if (f.mine) eqs.created_by = f.mine;
  const { data, error } = await sb.rnd().from("products").select("*").not("stage", "is", null).match(eqs).filter("killed_at", f.killed ? "not.is" : "is", null).order("updated_at", { ascending: false });
  if (error) throw error;
  const items = data;
  const ids = items.map((i) => i.id);
  if (!ids.length) return [];
  const [{ data: design }, { data: media }, { data: samples }] = await Promise.all([
    sb.rnd().from("design_tasks").select("product_id, status, assignee_id").in("product_id", ids),
    sb.rnd().from("media_requests").select("product_id, approval").in("product_id", ids),
    sb.rnd().from("sample_orders").select("product_id, status, supplier, created_at").in("product_id", ids).order("created_at", { ascending: false })
  ]);
  const names = await profileNames([
    ...items.map((i) => i.created_by),
    ...(design ?? []).map((d) => d.assignee_id)
  ]);
  const nm = (id) => id ? names.get(id) ?? null : null;
  const dBy = new Map((design ?? []).map((d) => [d.product_id, { status: d.status, assignee: nm(d.assignee_id) }]));
  const mBy = /* @__PURE__ */ new Map();
  for (const m of media ?? []) {
    const c = mBy.get(m.product_id) ?? { total: 0, passed: 0 };
    c.total += 1;
    if (m.approval === "pass") c.passed += 1;
    mBy.set(m.product_id, c);
  }
  const sBy = /* @__PURE__ */ new Map();
  for (const s of samples ?? []) if (!sBy.has(s.product_id)) sBy.set(s.product_id, { status: normOrderStatus(s.status), supplier: s.supplier });
  return items.map((i) => ({
    ...i,
    creator: nm(i.created_by),
    design: dBy.get(i.id) ?? null,
    media: mBy.get(i.id) ?? null,
    sample: sBy.get(i.id) ?? null
  }));
}
async function getPipelineDetail(id) {
  const [{ data: design }, { data: media }, { data: samples }] = await Promise.all([
    sb.rnd().from("design_tasks").select("*").eq("product_id", id).maybeSingle(),
    sb.rnd().from("media_requests").select("*").eq("product_id", id).order("created_at"),
    sb.rnd().from("sample_orders").select("*").eq("product_id", id).order("created_at")
  ]);
  return { design: design ?? null, media: media ?? [], samples: samples ?? [] };
}
async function pipelineStats(from, to) {
  const { data, error } = await sb.rnd().from("products").select("id, created_by, team_id, stage, product_group, killed_at, approved_at, created_at, entry_source, media_review_at").not("stage", "is", null);
  if (error) throw error;
  const items = data.filter((p) => inRange(entryDate(p), from, to));
  const ids = items.map((i) => i.id);
  const { data: samples } = ids.length ? await sb.rnd().from("sample_orders").select("product_id, received_at").in("product_id", ids).not("received_at", "is", null) : { data: [] };
  const received = /* @__PURE__ */ new Map();
  for (const s of samples ?? []) if (!received.has(s.product_id) || s.received_at < received.get(s.product_id)) received.set(s.product_id, s.received_at);
  const [names, teams] = await Promise.all([profileNames(items.map((i) => i.created_by)), getTeams()]);
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const order = [...STAGES];
  const blank = (key, name, team) => ({
    key,
    name,
    team,
    total: 0,
    killed: 0,
    sampleDays: null,
    _days: [],
    reached: Object.fromEntries(STAGES.map((s) => [s, 0])),
    groups: { gmv: 0, traffic: 0, profit: 0, return: 0 }
  });
  const people = /* @__PURE__ */ new Map(), byTeam = /* @__PURE__ */ new Map();
  for (const i of items) {
    const tName = i.team_id ? teamName.get(i.team_id) ?? null : null;
    const rows = [
      // nhân viên tách theo từng team (1 người có thể sưu tầm cho nhiều team)
      people.get(`${i.team_id ?? "-"}|${i.created_by ?? "?"}`) ?? blank(`${i.team_id ?? "-"}|${i.created_by ?? "?"}`, i.created_by ? names.get(i.created_by) ?? "?" : "?", tName ?? "Ch\u01B0a g\u1EAFn team"),
      byTeam.get(i.team_id ?? "-") ?? blank(i.team_id ?? "-", tName ?? "Ch\u01B0a g\u1EAFn team", null)
    ];
    people.set(rows[0].key, rows[0]);
    byTeam.set(rows[1].key, rows[1]);
    const idx = order.indexOf(i.stage);
    const days2 = i.approved_at && received.get(i.id) ? Math.max(0, Math.round((Date.parse(received.get(i.id)) - Date.parse(i.approved_at.slice(0, 10))) / 864e5)) : null;
    for (const r of rows) {
      r.total += 1;
      for (let k = 1; k <= idx; k++) r.reached[order[k]] += 1;
      if (i.killed_at) r.killed += 1;
      if (i.product_group) r.groups[i.product_group] += 1;
      if (days2 !== null) r._days.push(days2);
    }
  }
  const finish = (m) => [...m.values()].map(({ _days, ...r }) => ({ ...r, sampleDays: _days.length ? _days.reduce((a, b) => a + b, 0) / _days.length : null })).sort((a, b) => b.total - a.total);
  return { people: finish(people), teams: finish(byTeam), total: items.length };
}
async function getRndOptions() {
  const o2 = { ...DEFAULT_OPTIONS, ...await rndOptionsRaw() };
  const hadDraft = o2.order_status.some((x) => x.flag === "draft");
  const list = o2.order_status.map((x) => !hadDraft && x.value === "\u0110\u1EB7t h\xE0ng" ? { value: DRAFT_ORDER, color: 18, flag: "draft" } : { ...x, value: normOrderStatus(x.value) });
  o2.order_status = list.some((x) => x.flag === "draft") ? list : [{ value: DRAFT_ORDER, color: 18, flag: "draft" }, ...list];
  return o2;
}
async function channelCoverage(codes) {
  const { data: chans } = await sb.social().from("channels").select("id, name, platform").eq("is_active", true).order("platform").order("name");
  const channels = chans ?? [];
  const posted = /* @__PURE__ */ new Map();
  if (!codes.length) return { channels, posted };
  const posts = await fetchAll((a, b) => sb.social().from("posts").select("channel_id, product_codes").overlaps("product_codes", codes).order("id").range(a, b));
  for (const p of posts) for (const c of p.product_codes) if (codes.includes(c)) posted.set(c, (posted.get(c) ?? /* @__PURE__ */ new Set()).add(p.channel_id));
  return { channels, posted };
}
var entryDate, inRange, allTeams, getAllProfiles, rndOptionsRaw;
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
    entryDate = (p) => p.entry_source === "media" && p.media_review_at ? p.media_review_at : p.created_at;
    inRange = (iso, from, to) => {
      const d = VN_DAY_FMT.format(new Date(iso));
      return d >= from && d <= to;
    };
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
function actionOf(i, R) {
  const { stock, inStock, sl30, sold, videos, flags: f } = i;
  const k = i.days / 30;
  const lowStock = stock <= R.restock.minUnits || sl30 !== null && stock < sl30 * R.restock.coverDays / 30;
  const strong = f.star || f.win || sold !== null && sold >= R.restock.minSold * k;
  return strong && lowStock ? "produce" : f.star || f.win ? "traffic" : f.winTraffic ? "convert" : f.bad ? "bad" : inStock && videos <= R.push.maxVideos && (stock >= R.push.minStock || i.ageDays !== null && i.ageDays >= R.push.minAgeDays) ? i.footage === 0 && videos === 0 ? "shoot" : "video" : inStock && f.slow ? "slow" : null;
}
function viewOf(row, opt) {
  const end = opt.endAge ?? 0;
  const inWin = row.vids.filter((v) => v.age >= end && v.age < end + opt.days && (!opt.teams?.length || !!v.team && opt.teams.includes(v.team)) && (!opt.pageIds || !!v.channelId && opt.pageIds.includes(v.channelId)));
  const stock = opt.wh ? row.stockBy[opt.wh] ?? 0 : Object.values(row.stockBy).reduce((a, b) => a + b, 0);
  const teams = opt.teams ?? [];
  const mine = (l) => !teams.length || l.team !== null && teams.includes(l.team);
  const sold = row.sold30 === null ? null : row.sales.filter((l) => l.age >= end && l.age < end + opt.days && mine(l)).reduce((n, l) => n + l.qty, 0);
  const sl30 = row.sold30 === null ? null : teams.length && !opt.companyClass ? row.sales.filter((l) => l.age < 30 && mine(l)).reduce((n, l) => n + l.qty, 0) : row.sold30;
  const videos = inWin.length;
  const views = videos ? inWin.reduce((n, v) => n + v.views, 0) : null;
  const R = opt.rules ?? DEFAULT_SPU_RULES;
  const { inStock, other, bad, slow, normal, hot, active } = saleFlags(stock, sl30, R);
  const age = row.ageDays;
  const winTraffic = !!opt.win?.wt.has(row.code), win = !!opt.win?.order.has(row.code), star = winTraffic && win;
  const hasVideo = videos > 0;
  const flags = { active, inStock, hot, normal, other, slow, bad, star, win, winTraffic, hasVideo };
  const action = actionOf({ stock, inStock, sl30, sold, videos, ageDays: age, footage: row.footage, days: opt.days, flags: { star, win, winTraffic, bad, slow } }, R);
  const available = row.availBy === null ? null : opt.wh ? row.availBy[opt.wh] ?? 0 : Object.values(row.availBy).reduce((a, b) => a + b, 0);
  return { row, stock, available, sold, videos, views, flags, action };
}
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
async function loadSpuRules() {
  const { data } = await sb.core().from("settings").select("value").eq("key", SPU_RULES_KEY).maybeSingle();
  return mergeSpuRules(data?.value);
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

// src/lib/channel-market.ts
async function loadChannelMarkets() {
  try {
    return await cached();
  } catch {
    return {};
  }
}
var DEFAULT_MARKET, parseMarket, marketForSql, cached;
var init_channel_market = __esm({
  "src/lib/channel-market.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    DEFAULT_MARKET = "vn";
    parseMarket = (v) => v === "all" || v === "intl" || v === "vn" ? v : DEFAULT_MARKET;
    marketForSql = (m) => m === "vn" || m === "intl" ? m : "";
    cached = unstable_cache(async () => {
      const { data, error } = await sb.sales().from("channel_market").select("channel_id, market").limit(5e3);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.channel_id, r.market]));
    }, ["channel-market", "v1"], { tags: [TAG.channels, TAG.spuData], revalidate: 3600 });
  }
});

// src/lib/sku-overrides.ts
async function loadSkuOverrides() {
  try {
    return new Map((await cached2()).map((r) => [r.sku.toUpperCase(), r.spu_code]));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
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

// src/lib/spu-alias.ts
async function loadSpuAliases() {
  try {
    return new Map((await cached3()).map((r) => [r.old_code.toUpperCase(), r.new_code.toUpperCase()]));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
function expandCodes(aliases, codes) {
  if (!aliases.size) return codes;
  const want = new Set(codes.map((c) => c.toUpperCase()));
  const out = new Set(codes);
  for (const [o2, n] of aliases) if (want.has(n)) out.add(o2);
  return [...out];
}
function canonPosts(aliases, posts) {
  if (!aliases.size) return posts;
  const canon = canonOf(aliases);
  return posts.map((p) => ({ ...p, product_codes: [...new Set(p.product_codes.map(canon))] }));
}
var cached3, canonOf;
var init_spu_alias = __esm({
  "src/lib/spu-alias.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    cached3 = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().from("spu_aliases").select("old_code, new_code").order("old_code").range(a, b)),
      ["spu-aliases", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    canonOf = (aliases) => (code) => aliases.get(code.toUpperCase()) ?? code;
  }
});

// src/lib/staff-teams.ts
function buildStaffMatcher(profiles) {
  const ps = profiles.map((p) => ({ ...p, tk: nameTokens(p.name), code: p.teamCode ?? p.team, kd: shiftOf(p.name) }));
  const cache2 = /* @__PURE__ */ new Map();
  return (sapoName) => {
    const key = (sapoName ?? "").trim();
    if (!key) return null;
    if (cache2.has(key)) return cache2.get(key);
    const a = nameTokens(key), hint = hintOf(key);
    let out = null;
    if (a.length >= 2 || a.length === 1 && hint) {
      let cand = ps.filter((p) => a.every((w) => p.tk.includes(w)));
      if (!cand.length) cand = ps.filter((p) => p.tk.length >= 2 && p.tk.every((w) => a.includes(w)));
      if (hint) cand = cand.filter((p) => p.code === hint || p.team === hint);
      const kd = shiftOf(key);
      if (kd) {
        const same = cand.filter((p) => p.kd === kd);
        if (same.length) cand = same;
      }
      const teams = [...new Set(cand.map((p) => p.team))];
      if (teams.length === 1) out = teams[0];
    }
    cache2.set(key, out);
    return out;
  };
}
async function loadStaffTeams() {
  if (cached4 && Date.now() - cached4.at < 6e5) return cached4.fn;
  let fn = () => null;
  try {
    const db = supabaseOrders();
    const [{ data: teams, error: e1 }, { data: people, error: e2 }] = await Promise.all([
      db.from("teams").select("id, code, name, department"),
      db.from("profiles").select("full_name, team_id")
    ]);
    if (e1 || e2) throw e1 ?? e2;
    const team = new Map((teams ?? []).filter((t) => t.department === "kinh_doanh").map((t) => [t.id, t]));
    const profiles = (people ?? []).flatMap((p) => {
      const t = p.team_id ? team.get(p.team_id) : void 0;
      return t && p.full_name ? [{ name: String(p.full_name), team: TEAM_ALIAS[t.code] ?? String(t.name), teamCode: String(t.code) }] : [];
    });
    fn = buildStaffMatcher(profiles);
  } catch (e) {
    console.error("loadStaffTeams:", e);
  }
  cached4 = { at: Date.now(), fn };
  return fn;
}
async function loadStaffLookup() {
  const live = await loadStaffTeams();
  let saved = /* @__PURE__ */ new Map();
  try {
    const { data } = await sb.sales().from("staff_teams").select("sapo_name, team").not("team", "is", null);
    saved = new Map((data ?? []).map((r) => [String(r.sapo_name).trim(), String(r.team)]));
  } catch {
  }
  return (n) => {
    const k = (n ?? "").trim();
    return k ? saved.get(k) ?? live(k) : null;
  };
}
var TEAM_ALIAS, SUFFIX_TEAM, NOISE, fold2, words, nameTokens, hintOf, shiftOf, cached4;
var init_staff_teams = __esm({
  "src/lib/staff-teams.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    TEAM_ALIAS = { HN: "H\u1ED3ng Ng\u1ECDc", "T\u0110Q": "\u0110\xE1 qu\xFD", GB: "Global" };
    SUFFIX_TEAM = { tmdt: "TM\u0110T", store: "SHOP", nlb: "NLB", hlb: "HLB", tav: "TAV", ntd: "NT\u0110", global: "GB", dvl: "\u0110VL" };
    NOISE = /* @__PURE__ */ new Set(["kd1", "kd2", "kd3", "kho", "demo", "test", "admin", "sale", "sales", "nv", "ql", "thi", "van"]);
    fold2 = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
    words = (s) => fold2(s).replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
    nameTokens = (s) => words(s).filter((w) => !NOISE.has(w) && !(w in SUFFIX_TEAM));
    hintOf = (s) => words(s).map((w) => SUFFIX_TEAM[w]).find(Boolean) ?? null;
    shiftOf = (s) => words(s).find((w) => /^kd[123]$/.test(w)) ?? null;
    cached4 = null;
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
  const msg2 = e instanceof Error ? e.message : String(e);
  const cause = e && typeof e === "object" && "cause" in e ? e.cause : void 0;
  return msg2 === "fetch failed" || cause?.code === "UND_ERR_SOCKET" || /ECONNREFUSED|ECONNRESET|other side closed|socket hang up/i.test(cause?.message ?? msg2);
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
async function loadSpuRows() {
  if (cache && Date.now() - cache.at < 3e5) return cache.rows;
  return (await computeSpuRows(false)).rows;
}
async function computeSpuRows(light) {
  const today = todayVN();
  const since = addDays2(today, -29);
  const [accounts, teams, staffTeam] = await Promise.all([getAccounts(), getTeams(), loadStaffLookup()]);
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const chanById = new Map(accounts.map((a) => [a.id, a]));
  const chanByTikTok = new Map(accounts.filter((a) => a.platform === "tiktok").map((a) => [normTikTokName(a.name), a]));
  const teamOfChannel = (id) => {
    const a = id ? chanById.get(id) : void 0;
    return a?.team_id ? teamName.get(a.team_id) ?? null : null;
  };
  const teamOfTags = (tags) => {
    if (!tags) return null;
    const parts = tags.split(",").map((t) => t.trim());
    for (const t of parts) {
      const m = t.match(/^(?:page_id_)?(\d{6,})$/i);
      if (m) {
        const tm = teamOfChannel(m[1]);
        if (tm) return tm;
      }
    }
    for (const t of parts) {
      const m = t.match(/^tiktok_business_(?!id_)(.+)$/i);
      if (m) {
        const n = normTikTokName(m[1]);
        const a = chanByTikTok.get(n) ?? chanById.get(TT_NAME_PREFIX + n);
        const tm = a?.team_id ? teamName.get(a.team_id) ?? null : null;
        if (tm) return tm;
      }
    }
    return null;
  };
  const canon = canonOf(await loadSpuAliases());
  const [skuSum, stockRaw0, catalog, sold, posts, ownImages, skuOv, ownNames, receipts, excluded] = await Promise.all([
    loadSkuSummary(),
    loadStock(),
    loadCatalog(),
    // ~11.000 dòng: bộ đệm chung chia đoạn 3.000 dòng (mỗi mục < 2 MB)
    loadSold30(since, today, (staff, tags) => isAdsTags(tags) || teamOfTags(tags) === ADS_TEAM ? ADS_TEAM : staffTeam(staff) ?? teamOfTags(tags), teamOfChannel, canon),
    light ? Promise.resolve([]) : loadVideoPosts(today),
    // ~30.000 video gắn mã: bộ đệm chung chia đoạn theo thời gian (nội dung / link / ảnh bìa chỉ nạp khi mở ngăn video — loadVideoDetails)
    loadOwnImages(),
    loadSkuOverrides(),
    loadOwnNames(),
    loadReceipts(),
    loadExcluded()
  ]);
  const stockRaw = stockRaw0.map((s) => ({ ...s, code: canon(s.code) }));
  const splitCodes = new Set([...skuOv.values()].flatMap((c) => [c, c.slice(0, -1)]));
  const sales30 = sold.map;
  const variants = /* @__PURE__ */ new Map();
  for (const k of skuSum) {
    const c = canon(k.code);
    variants.set(c, (variants.get(c) ?? 0) + k.variants);
  }
  for (const s of stockRaw) if (!variants.has(s.code)) variants.set(s.code, 1);
  for (const c of sales30.keys()) if (c && !variants.has(c)) variants.set(c, 1);
  const stockHasAvail = stockRaw.some((s) => s.available !== null);
  const availBy = /* @__PURE__ */ new Map();
  const stockBy = /* @__PURE__ */ new Map(), incoming = /* @__PURE__ */ new Map(), ageW = /* @__PURE__ */ new Map();
  for (const s of stockRaw) {
    const m = stockBy.get(s.code) ?? {};
    if (s.stock > 0) m[s.warehouse] = (m[s.warehouse] ?? 0) + s.stock;
    stockBy.set(s.code, m);
    incoming.set(s.code, (incoming.get(s.code) ?? 0) + s.incoming);
    if (s.available !== null) {
      const am = availBy.get(s.code) ?? {};
      am[s.warehouse] = (am[s.warehouse] ?? 0) + s.available;
      availBy.set(s.code, am);
    }
    if (!receipts.bySku.size && s.stock > 0 && s.start_date) {
      const a = ageW.get(s.code) ?? { w: 0, d: 0 };
      a.w += s.stock;
      a.d += s.stock * Math.max(0, dayDiff(s.start_date, today));
      ageW.set(s.code, a);
    }
  }
  const ageApprox = /* @__PURE__ */ new Set();
  if (receipts.bySku.size && receipts.first) {
    const floorAge = Math.max(0, dayDiff(receipts.first, today));
    const perSku = /* @__PURE__ */ new Map();
    for (const s of stockRaw) if (s.stock > 0 && s.sku) {
      const k = s.sku.toUpperCase(), c = perSku.get(k) ?? { code: s.code, total: 0 };
      c.total += s.stock;
      perSku.set(k, c);
    }
    for (const [sku, { code, total }] of perSku) {
      let need = total;
      const a = ageW.get(code) ?? { w: 0, d: 0 };
      for (const [date, qty] of receipts.bySku.get(sku) ?? []) {
        if (need <= 0) break;
        const take = Math.min(qty, need);
        a.w += take;
        a.d += take * Math.max(0, dayDiff(date, today));
        need -= take;
      }
      if (need > 0) {
        a.w += need;
        a.d += need * floorAge;
        ageApprox.add(code);
      }
      ageW.set(code, a);
    }
  }
  const skuName = /* @__PURE__ */ new Map();
  for (const k of skuSum) if (k.name && !skuName.has(k.code) && canon(k.code) === k.code) skuName.set(k.code, k.name);
  const info = /* @__PURE__ */ new Map();
  for (const c of catalog) {
    const k = spuOf(c.code);
    const cur = info.get(k);
    if (!cur || c.code.toUpperCase() === k && !cur.name) info.set(k, { name: c.name, image: c.image_url });
  }
  for (const [c, url] of ownImages) info.set(c, { name: info.get(c)?.name ?? null, image: url });
  const chan = new Map(accounts.map((a) => [a.id, a]));
  const vidsBy = /* @__PURE__ */ new Map();
  for (const p of posts) {
    const ch = chan.get(p.channel_id);
    if (!ch) continue;
    const vid = {
      id: p.id,
      channelId: p.channel_id,
      age: Math.max(0, dayDiff(vnDay2(p.published_at), today)),
      views: Number(p.views ?? 0),
      platform: ch ? PLATFORM[ch.platform] ?? "FB" : "FB",
      channel: ch?.name ?? "\u2014",
      team: ch?.team_id ? teamName.get(ch.team_id) ?? null : null
    };
    for (const c of new Set((p.product_codes ?? []).map((x) => canon(spuOf(x))))) (vidsBy.get(c) ?? vidsBy.set(c, []).get(c)).push(vid);
  }
  const rows = [];
  for (const [code, n] of variants) {
    if (!code) continue;
    const stock = stockBy.get(code) ?? {};
    const a = ageW.get(code), vids = vidsBy.get(code) ?? [];
    const i = info.get(code);
    const own = ownNames.get(code);
    const catName = splitCodes.has(code) ? null : i?.name;
    const name = pickName([own, catName, skuName.get(code), i?.name], code);
    if (excluded.has(code) || isNonProduct(name, code)) continue;
    rows.push({
      code,
      name,
      group: groupOfProduct(own || catName || skuName.get(code) || i?.name, code),
      variants: n,
      image: i?.image ?? null,
      stockBy: stock,
      availBy: stockHasAvail ? availBy.get(code) ?? {} : null,
      incoming: incoming.get(code) ?? 0,
      ageDays: a && a.w > 0 ? Math.round(a.d / a.w) : null,
      ageApprox: ageApprox.has(code),
      sold30: sales30.has(code) ? sales30.get(code) : sales30.size ? 0 : null,
      soldBy: sold.byTeam.get(code) ?? {},
      sales: sold.saleLines.get(code) ?? [],
      vids,
      footage: null,
      teams: [...new Set(vids.map((v) => v.team).filter((t) => !!t))]
    });
  }
  const meta = { salesSource: sold.source, salesLines: sold.lines, salesQty: sold.qty, salesFrom: sold.from, salesTo: sold.to, skus: skuSum.reduce((n, k) => n + k.variants, 0), teamQty: sold.teamQty };
  if (!light) cache = { at: Date.now(), rows, meta };
  return { rows, meta };
}
async function loadVideoPosts(today) {
  const edges = [1, -29, -79, -129, -194, -259, -329, -(VIDEO_DAYS - 1)].map((n) => `${addDays2(today, n)}T00:00:00+07:00`);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const parts = await Promise.all(edges.slice(0, -1).map((hi, i) => (i === 0 ? recentVideos : olderVideos)(edges[i + 1], hi)));
      return parts.flat().sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0).map(([id, channel_id, published_at, views, product_codes]) => ({ id, channel_id, published_at, views, product_codes }));
    } catch (e) {
      console.error("loadVideoPosts l\u1ED7i:", e instanceof Error ? e.message : e);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 2e3));
    }
  }
  return [];
}
async function loadSkuSummary() {
  try {
    return await skuSummaryCached();
  } catch {
  }
  const out = /* @__PURE__ */ new Map();
  for (const k of await loadSkus()) {
    const c = spuOf(k.code || k.sku), cur = out.get(c) ?? { code: c, variants: 0, name: null };
    cur.variants += 1;
    if (k.name && !cur.name) cur.name = k.name;
    out.set(c, cur);
  }
  return [...out.values()];
}
async function loadExcluded() {
  try {
    return new Set(await excludedCached());
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
function pickName(cands, fallback) {
  const list = cands.map((c) => c?.trim()).filter((c) => !!c);
  return list.find((c) => !isCraftName(c)) ?? list[0] ?? fallback;
}
async function loadOwnNames() {
  try {
    return new Map(await ownNamesCached());
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
async function loadOwnImages() {
  try {
    return (await ownImagesCached()).map(([c, u]) => [c, u.startsWith("http") ? u : IMG_BASE + u]);
  } catch {
    return [];
  }
}
async function loadSkus() {
  const q = (cols) => fetchAll((a, b) => sb.sales().from("inventory_skus").select(cols).order("sku").range(a, b));
  try {
    return await q("sku, code, name");
  } catch {
    try {
      return await q("sku, code");
    } catch {
      return [];
    }
  }
}
async function loadReceipts() {
  const bySku = /* @__PURE__ */ new Map();
  let first = null;
  try {
    for (const [sku, d, q] of await receiptsCached()) {
      (bySku.get(sku) ?? bySku.set(sku, []).get(sku)).push([d, q]);
      if (!first || d < first) first = d;
    }
  } catch {
  }
  return { bySku, first };
}
async function loadCatalog() {
  try {
    return (await Promise.all(Array.from({ length: CATALOG_CHUNKS }, (_, i) => catalogChunk(i)))).flat();
  } catch {
    return [];
  }
}
async function loadStock() {
  try {
    return await stockCached();
  } catch {
    return loadStockFresh();
  }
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
async function loadSold30(since, today, teamOfLine, teamOfChannel, canon = (c) => c) {
  const out = /* @__PURE__ */ new Map(), byTeam = /* @__PURE__ */ new Map(), saleLines = /* @__PURE__ */ new Map();
  const add = (code, qty, team, day) => {
    out.set(code, (out.get(code) ?? 0) + qty);
    (saleLines.get(code) ?? saleLines.set(code, []).get(code)).push({ age: Math.max(0, dayDiff(day, today)), qty, team });
    if (team) {
      const m = byTeam.get(code) ?? {};
      m[team] = (m[team] ?? 0) + qty;
      byTeam.set(code, m);
    }
  };
  const none = { map: out, byTeam, saleLines, source: "none", lines: 0, qty: 0, teamQty: 0, from: null, to: null };
  try {
    const groups = await orderGroupsCached(since);
    if (groups.length) {
      let qty = 0, teamQty = 0, lines = 0;
      const days2 = [];
      for (const g of groups) {
        lines += Number(g.lines);
        if (/hủy|huỷ/i.test(g.status ?? "")) continue;
        const n = Number(g.qty), team = teamOfLine(g.staff ?? null, g.tags ?? null);
        days2.push(g.day);
        add(canon(spuOf(g.code)), n, team, g.day);
        qty += n;
        if (team) teamQty += n;
      }
      days2.sort();
      return { map: out, byTeam, saleLines, source: "orders", lines, qty, teamQty, from: days2[0] ?? null, to: days2[days2.length - 1] ?? null };
    }
  } catch (e) {
    if (!isMissingFunction(e)) throw e;
  }
  const q = (cols) => fetchAll((a, b) => sb.sales().from("imported_order_lines").select(cols).gt("price", 0).gte("ordered_at", `${since}T00:00:00+07:00`).order("order_id").order("sku").range(a, b));
  try {
    let rows;
    try {
      rows = await q("code, qty, status, ordered_at, tags, staff");
    } catch {
      try {
        rows = await q("code, qty, status, ordered_at, tags");
      } catch {
        rows = await q("code, qty, status, ordered_at");
      }
    }
    if (rows.length) {
      let qty = 0, teamQty = 0;
      const days2 = [];
      for (const r of rows) {
        if (/hủy|huỷ/i.test(r.status ?? "")) continue;
        const n = Number(r.qty ?? 0), team = teamOfLine(r.staff ?? null, r.tags ?? null);
        days2.push(vnDay2(r.ordered_at));
        add(canon(spuOf(r.code)), n, team, vnDay2(r.ordered_at));
        qty += n;
        if (team) teamQty += n;
      }
      days2.sort();
      return { map: out, byTeam, saleLines, source: "orders", lines: rows.length, qty, teamQty, from: days2[0] ?? null, to: days2[days2.length - 1] ?? null };
    }
  } catch {
  }
  try {
    const rows = await fetchAll((a, b) => sb.sales().from("daily_sales").select("code, qty_sold, page_id, date").gte("date", since).neq("channel", "bao_hanh").order("date").order("code").range(a, b));
    let qty = 0, teamQty = 0;
    for (const r of rows) {
      const n = Number(r.qty_sold ?? 0), team = teamOfChannel(r.page_id);
      add(canon(spuOf(r.code)), n, team, r.date);
      qty += n;
      if (team) teamQty += n;
    }
    if (rows.length) return { map: out, byTeam, saleLines, source: "sapo", lines: rows.length, qty, teamQty, from: since, to: null };
  } catch {
  }
  return none;
}
var DAY5, vnDay2, dayDiff, addDays2, PLATFORM, ADS_TEAM, ADS_TAGS, isAdsTags, VIDEO_DAYS, cache, videoChunk, recentVideos, olderVideos, skuSummaryCached, IMG_BASE, ownImagesCached, ownNamesCached, excludedCached, isCraftName, receiptsCached, CATALOG_CHUNK, CATALOG_CHUNKS, catalogChunk, stockCached, orderGroupsCached;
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
    DAY5 = 864e5;
    vnDay2 = (iso) => VN_DAY_FMT.format(new Date(iso));
    dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY5);
    addDays2 = (d, n) => new Date(Date.parse(d) + n * DAY5).toISOString().slice(0, 10);
    PLATFORM = { facebook: "FB", instagram: "IG", tiktok: "TT" };
    ADS_TEAM = "ADS";
    ADS_TAGS = ["page_id_1659994180936411", "page_HuyK - Trang s\u1EE9c thi\u1EBFt k\u1EBF"].map((t) => t.toLowerCase());
    isAdsTags = (tags) => !!tags && tags.split(",").some((t) => ADS_TAGS.includes(t.trim().toLowerCase()));
    VIDEO_DAYS = 360;
    cache = null;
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
    isCraftName = (n) => /^\s*[(\[]?\s*chế\s*tác/i.test(String(n ?? "").normalize("NFC"));
    receiptsCached = unstable_cache(
      async () => (await fetchAll((a, b) => sb.sales().from("stock_receipts").select("sku, received_on, qty").order("sku").order("received_on", { ascending: false }).range(a, b))).map((r) => [r.sku.toUpperCase(), r.received_on, Number(r.qty)]),
      ["stock-receipts", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    CATALOG_CHUNK = 3e3;
    CATALOG_CHUNKS = 8;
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
        const one3 = await heavyRpc(() => sb.sales().rpc("spu_order_groups_json", { p_since }), 3, 2e3);
        if (!one3.error) return one3.data.map(([code, day, staff, tags, status, qty, lines]) => ({ code, day, staff, tags, status, qty, lines }));
        if (!isMissingFunction(one3.error)) throw one3.error;
        return fetchAll((a, b) => sb.sales().rpc("spu_order_groups", { p_since }).range(a, b));
      },
      ["spu-order-groups", "v3"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
  }
});

// src/lib/video-win-data.ts
async function loadFirstDaysLocal(uniq, days2) {
  const out = /* @__PURE__ */ new Map();
  const parts = [];
  for (let i = 0; i < uniq.length; i += 2500) parts.push(uniq.slice(i, i + 2500));
  for (let i = 0; i < parts.length; i += 4) {
    const res = await Promise.all(parts.slice(i, i + 4).map((c) => sb.sales().rpc("video_first_days", { p: { ids: c, days: days2 } })));
    for (const { data, error } of res) {
      if (error || !Array.isArray(data)) continue;
      for (const r of data) out.set(String(r.id), { views: Number(r.views) || 0, viewers: Number(r.viewers) || 0, exact: !!r.exact, unknown: !!r.unknown });
    }
  }
  return out;
}
async function loadFirstDays(ids, days2) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return /* @__PURE__ */ new Map();
  const { nestThin: nestThin2, nestPost: nestPost2 } = await Promise.resolve().then(() => (init_nest(), nest_exports));
  if (nestThin2()) {
    const rec = await nestPost2("/spu/video-first-days", { ids: uniq, days: days2 });
    return new Map(Object.entries(rec ?? {}));
  }
  return loadFirstDaysLocal(uniq, days2);
}
var init_video_win_data = __esm({
  "src/lib/video-win-data.ts"() {
    "use strict";
    init_server_only();
    init_admin();
  }
});

// src/lib/spu-query.ts
function viewFromSql(r, q) {
  const sf = saleFlags(r.stock, r.sl30, q.rules);
  const flags = { active: sf.active, inStock: sf.inStock, hot: sf.hot, normal: sf.normal, other: sf.other, slow: sf.slow, bad: sf.bad, star: r.star, win: r.win, winTraffic: r.wt, hasVideo: r.videos > 0 };
  const row = {
    code: r.code,
    name: r.name,
    group: r.grp,
    variants: r.variants ?? 1,
    image: r.image ?? null,
    stockBy: {},
    availBy: null,
    incoming: r.incoming,
    ageDays: r.age_days,
    ageApprox: r.age_approx,
    sold30: r.sold30,
    sales: [],
    soldBy: {},
    vids: [],
    footage: null,
    teams: r.video_teams
  };
  const action = actionOf({ stock: r.stock, inStock: sf.inStock, sl30: r.sl30, sold: r.sold, videos: r.videos, ageDays: r.age_days, footage: null, days: q.days, flags: { star: r.star, win: r.win, winTraffic: r.wt, bad: sf.bad, slow: sf.slow } }, q.rules);
  return { row, stock: r.stock, available: r.available ?? null, sold: r.sold, videos: r.videos, views: r.views, views3: r.views3 ?? null, flags, action };
}
var spuReadMode;
var init_spu_query = __esm({
  "src/lib/spu-query.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_db_gate();
    init_spu_data();
    init_data();
    init_pipeline();
    init_channel_market();
    init_video_win_data();
    init_spu_tracking();
    init_vn_date();
    spuReadMode = () => process.env.SPU_READ_MODE === "legacy" ? "legacy" : "sql";
  }
});

// src/lib/spu-videos.ts
function spuVideos(row, opt, today) {
  const end = opt.endAge ?? 0;
  return row.vids.filter((v) => v.age >= end && v.age < end + opt.days).map((v) => ({
    id: v.id ?? "",
    title: v.title?.trim() || "(kh\xF4ng c\xF3 n\u1ED9i dung)",
    platform: v.platform ?? "FB",
    channel: v.channel ?? "\u2014",
    team: v.team ?? null,
    date: new Date(Date.parse(today) - v.age * 864e5).toISOString().slice(0, 10),
    views: v.views,
    url: v.url ?? null,
    thumb: v.thumb ?? null,
    first3d: v.first3d
  })).sort((a, b) => b.date.localeCompare(a.date));
}
var init_spu_videos = __esm({
  "src/lib/spu-videos.ts"() {
    "use strict";
  }
});

// src/lib/spu-dash.ts
function dashLegacy(rows, q) {
  const { days: days2, endAge, teams, rules: R, win } = q;
  const period = rows.map((r) => viewOf(r, { wh: null, days: days2, endAge, rules: R, teams, pageIds: q.pageIds ?? void 0, win }));
  const company = rows.map((r) => viewOf(r, { wh: null, days: days2, endAge, rules: R, win }));
  const stockStatus = /* @__PURE__ */ new Map();
  for (const v of period) {
    if (v.flags.bad) stockStatus.set(v.row.code, "bad");
    else if (v.flags.slow) stockStatus.set(v.row.code, "slow");
    else if (v.flags.hot) stockStatus.set(v.row.code, "hot");
  }
  const videoCats = [...period.reduce((m, v) => m.set(v.row.group, (m.get(v.row.group) ?? 0) + v.videos), /* @__PURE__ */ new Map())].map(([name, posted]) => ({ name, posted })).filter((c) => c.posted > 0).sort((a, b) => b.posted - a.posted || (a.name < b.name ? -1 : 1));
  const picks = [(v) => v.flags.active, (v) => v.flags.inStock, (v) => v.flags.slow, (v) => v.flags.bad, (v) => v.flags.hot];
  const videoGroups = DASH_GROUPS.map(([label, tone], i) => {
    const inGroup = new Set(company.filter(picks[i]).map((v) => v.row.code));
    const vs = period.filter((v) => inGroup.has(v.row.code));
    return { label, tone, spu: inGroup.size, withVideo: vs.filter((v) => v.videos > 0).length, posted: vs.reduce((n, v) => n + v.videos, 0) };
  });
  const act = company.filter((v) => v.flags.active);
  const s0 = { active: act.length, hot: act.filter((v) => v.flags.hot).length, normal: act.filter((v) => v.flags.normal).length, slow: act.filter((v) => v.flags.slow).length, bad: act.filter((v) => v.flags.bad).length, noStockSold: act.filter((v) => !v.flags.inStock).length };
  const s1Codes = new Set(period.filter((v, i) => company[i].flags.active && v.videos > 0).map((v) => v.row.code));
  const s1 = { total: s1Codes.size };
  const winNow = { wt: act.filter((v) => v.flags.winTraffic).length, win: act.filter((v) => v.flags.win).length, star: act.filter((v) => v.flags.star).length };
  const alertViews = company.filter((v) => !teams.length || v.row.teams.some((n) => teams.includes(n)));
  const vids = alertViews.filter((v) => v.flags.inStock && v.videos > 0).flatMap((v) => spuVideos(v.row, { days: days2, endAge }, q.today).map((x) => ({ x, code: v.row.code }))).sort((a, b) => b.x.views - a.x.views);
  return { s0, s1, winNow, s1Codes, videoCats, videoGroups, stockStatus, activeCodes: new Set(act.map((v) => v.row.code)), alertViews, vids: { total: vids.length, items: vids.slice(0, q.limit) } };
}
async function dashFromSql(d, q) {
  const accounts = await getAccounts();
  const chan = new Map(accounts.map((a) => [a.id, a]));
  const vnDay6 = (iso) => VN_DAY_FMT.format(new Date(iso));
  const PLATFORM2 = { facebook: "FB", instagram: "IG", tiktok: "TT" };
  const items = d.alerts.top_videos.map((t) => {
    const ch = chan.get(t.channel_id);
    return { code: t.code, x: { id: t.id, title: "(kh\xF4ng c\xF3 n\u1ED9i dung)", platform: ch ? PLATFORM2[ch.platform] ?? "FB" : "FB", channel: ch?.name ?? "\u2014", team: null, date: vnDay6(t.published_at), views: Number(t.views), url: null, thumb: null } };
  });
  const stockStatus = /* @__PURE__ */ new Map();
  for (const k of ["hot", "slow", "bad"]) for (const c of d.stock_status[k]) stockStatus.set(c, k);
  const tones = new Map(DASH_GROUPS);
  return {
    s0: { active: d.s0.active, hot: d.s0.hot, normal: d.s0.normal, slow: d.s0.slow, bad: d.s0.bad, noStockSold: d.s0.no_stock_sold },
    // S2–S4 đếm từ cờ Win của request này ∩ SPU Active — không lấy d.win của SQL (Nest cache từng bỏ args → S2 = 0 dù /spu có 3)
    s1: d.s1,
    winNow: {
      wt: d.active_codes.filter((c) => q.win.wt.has(c)).length,
      win: d.active_codes.filter((c) => q.win.order.has(c)).length,
      star: d.active_codes.filter((c) => q.win.wt.has(c) && q.win.order.has(c)).length
    },
    s1Codes: new Set(d.s1_codes),
    videoCats: d.cats,
    videoGroups: d.groups.map((g) => ({ label: g.label, tone: tones.get(g.label) ?? "var(--ink-1)", spu: g.spu, withVideo: g.with_video, posted: g.posted })),
    stockStatus,
    activeCodes: new Set(d.active_codes),
    alertViews: d.alerts.rows.map((r) => viewFromSql(r, { days: q.days, rules: q.rules })),
    vids: { total: Number(d.alerts.vids_total), items }
  };
}
async function loadDashSpu(q) {
  if (spuReadMode() === "sql") {
    let data = null, error = null;
    try {
      data = await dashRpc(dashRpcParams(q));
    } catch (e) {
      error = { message: e instanceof Error ? e.message : String(e) };
    }
    if (!error && data && data.s0 && data.refreshed_at) return { ...await dashFromSql(data, q), source: "sql" };
    if (error) console.error("spu_dash l\u1ED7i:", error.message);
  }
  return { ...dashLegacy(await loadSpuRows(), q), source: "legacy" };
}
var DASH_GROUPS, dashRpcParams, dashRpc;
var init_spu_dash = __esm({
  "src/lib/spu-dash.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_db_gate();
    init_admin();
    init_cache_tags();
    init_data();
    init_spu_data();
    init_spu_query();
    init_spu_tracking();
    init_spu_videos();
    init_vn_date();
    DASH_GROUPS = [["SPU Active", "var(--ink-1)"], ["SPU c\xF2n h\xE0ng", "var(--good)"], ["SPU b\xE1n ch\u1EADm", "var(--warn-ink)"], ["SPU t\u1ED3n x\u1EA5u", "var(--bad)"], ["SPU b\xE1n ch\u1EA1y", "var(--star)"]];
    dashRpcParams = (q) => ({
      today: q.today,
      days: q.days,
      end_age: q.endAge,
      teams: q.teams,
      channels: q.pageIds,
      slow_below: q.rules.sales.slowBelow,
      normal_below: q.rules.sales.normalBelow,
      alert_limit: q.limit,
      wt: [...q.win.wt],
      ord: [...q.win.order]
    });
    dashRpc = unstable_cache(async (p) => {
      const { data, error } = await heavyRpc(() => sb.sales().rpc("spu_dash", { p }));
      if (error) throw new Error(error.message);
      return data;
    }, ["spu-dash-rpc", "v1"], { tags: [TAG.spuData], revalidate: 21600 });
  }
});

// src/lib/spu-winflags.ts
function computeWinFlags(posts, sales, rules, saleCode = (c) => c) {
  const first = /* @__PURE__ */ new Map();
  const byCode = /* @__PURE__ */ new Map();
  for (const p of posts) {
    const day = vnDay3(p.published_at);
    for (const c of new Set(p.product_codes.map((x) => x.toUpperCase()))) {
      if (!first.has(c) || day < first.get(c)) first.set(c, day);
      const l = byCode.get(c);
      const e = { day, views: Number(p.views ?? 0), comments: Number(p.comments ?? 0) };
      if (l) l.push(e);
      else byCode.set(c, [e]);
    }
  }
  const wt = /* @__PURE__ */ new Set();
  for (const [c, f] of first) {
    const end = addDays3(f, rules.traffic.days - 1);
    let v = 0, cm = 0;
    for (const e of byCode.get(c)) if (e.day <= end) {
      v += e.views;
      cm += e.comments;
    }
    if (v >= rules.traffic.views && cm >= rules.traffic.comments) wt.add(c);
  }
  const bySale = /* @__PURE__ */ new Map();
  for (const r of sales) {
    const l = bySale.get(r.code);
    if (l) l.push(r);
    else bySale.set(r.code, [r]);
  }
  const order = /* @__PURE__ */ new Set();
  for (const [c, f] of first) {
    const end = addDays3(f, rules.order.days - 1);
    const qty = (bySale.get(saleCode(c)) ?? []).filter((r) => r.date >= f && r.date <= end).reduce((n, r) => n + Number(r.qty_sold) - Number(r.qty_returned), 0);
    if (qty >= rules.order.qty) order.add(c);
  }
  return { wt: [...wt].sort(), order: [...order].sort() };
}
async function computeFromDb(a) {
  const want = a.codes ? [...new Set(a.codes.map((c) => c.toUpperCase()))] : null;
  const [{ data: ch }, { data: prod }, aliases] = await Promise.all([
    sb.social().from("channels").select("id").eq("is_active", true),
    sb.rnd().from("products").select("code, sapo_code").not("sapo_code", "is", null),
    // mã R&D có mã Sapo riêng (số bán nằm ở mã Sapo)
    loadSpuAliases()
    // quy đổi mã SPU cũ → mới (migration 066)
  ]);
  const canon = canonOf(aliases);
  const sapo = new Map((prod ?? []).filter((p) => p.code && p.sapo_code).map((p) => [String(p.code).toUpperCase(), String(p.sapo_code).toUpperCase()]));
  const saleCode = (c) => canon(sapo.get(c) ?? c);
  const salesPages = a.salesPageIds !== void 0 ? a.salesPageIds : a.pageIds;
  const loadSales = (codes) => codes.length ? loadDailySales({
    codes: expandCodes(aliases, [...new Set(codes.map(saleCode))]),
    from: a.from,
    to: addDays3(a.to, a.rules.order.days),
    channels: a.channels.length ? a.channels : void 0,
    pageIds: salesPages ? salesPages.length ? salesPages : ["-"] : void 0
  }) : Promise.resolve([]);
  const postsQuery = () => {
    let q = sb.social().from("posts").select("channel_id, published_at, product_codes, views, comments").in("kind", ["video", "reel"]).neq("product_codes", "{}").gte("published_at", `${a.from}T00:00:00+07:00`).lte("published_at", `${a.to}T23:59:59+07:00`);
    if (a.pageIds) q = q.in("channel_id", a.pageIds.length ? a.pageIds : ["-"]);
    if (want) {
      const ex = expandCodes(aliases, want);
      q = q.overlaps("product_codes", [.../* @__PURE__ */ new Set([...ex, ...ex.map((c) => c.toLowerCase())])]);
    }
    return q;
  };
  const loadPosts = () => fetchAllByKey(
    (after, limit) => {
      let q = postsQuery();
      if (after) q = q.gt("published_at", after);
      return q.order("published_at").order("id").limit(limit);
    },
    (r) => r.published_at,
    () => fetchAll((x, y) => postsQuery().order("published_at").order("id").range(x, y))
  );
  const active = new Set((ch ?? []).map((c) => c.id));
  let posts, sales;
  if (want) [posts, sales] = await Promise.all([loadPosts(), loadSales(want)]);
  else {
    posts = await loadPosts();
    sales = await loadSales([...new Set(posts.filter((p) => active.has(p.channel_id)).flatMap((p) => p.product_codes.map((c) => c.toUpperCase())))]);
  }
  const kept = canonPosts(aliases, posts.filter((p) => active.has(p.channel_id)));
  const salesC = aliases.size ? sales.map((r) => ({ ...r, code: canon(r.code) })) : sales;
  return computeWinFlags(kept, salesC, a.rules, saleCode);
}
async function loadLaunchWinFlags(a) {
  const norm = { ...a, codes: a.codes ? [...new Set(a.codes.map((c) => c.toUpperCase()))].sort() : void 0, pageIds: a.pageIds ? [...a.pageIds].sort() : null, salesPageIds: a.salesPageIds === void 0 ? void 0 : a.salesPageIds ? [...a.salesPageIds].sort() : null, channels: [...a.channels].sort() };
  let out;
  try {
    out = await cached5(norm);
  } catch {
    out = await computeFromDb(norm);
  }
  return { wt: new Set(out.wt), order: new Set(out.order) };
}
async function rollingFromDb(a) {
  const salesPages = a.salesPageIds !== void 0 ? a.salesPageIds : a.pageIds;
  const [gainRes, sales] = await Promise.all([
    heavyRpc(() => sb.sales().rpc("spu_traffic_gain", { p: { today: a.today, days: a.rules.traffic.days, ...a.pageIds ? { channels: a.pageIds } : {} } })),
    loadDailySales({
      from: addDays3(a.today, -(a.rules.order.days - 1)),
      to: a.today,
      channels: a.channels.length ? a.channels : void 0,
      pageIds: salesPages ? salesPages.length ? salesPages : ["-"] : void 0
    })
  ]);
  const wt = [];
  let meta = { base: addDays3(a.today, -a.rules.traffic.days), trafficReady: false, videos: 0, unknownVideos: 0 };
  if (!gainRes.error && gainRes.data) {
    const g = gainRes.data;
    for (const r of g.rows) if (Number(r.views) >= a.rules.traffic.views && Number(r.comments) >= a.rules.traffic.comments) wt.push(r.code.toUpperCase());
    meta = { base: g.base, trafficReady: true, videos: g.videos, unknownVideos: g.unknown };
  }
  const canon = canonOf(await loadSpuAliases());
  const net = /* @__PURE__ */ new Map();
  for (const r of sales) {
    const c = canon(r.code);
    net.set(c, (net.get(c) ?? 0) + Number(r.qty_sold) - Number(r.qty_returned));
  }
  const order = [...net].filter(([, q]) => q >= a.rules.order.qty).map(([c]) => c).sort();
  return { wt: wt.sort(), order, meta };
}
async function loadRollingWin(a) {
  const today = a.today ?? vnDay3((/* @__PURE__ */ new Date()).toISOString());
  const norm = { today, pageIds: a.pageIds ? [...a.pageIds].sort() : null, salesPageIds: a.salesPageIds === void 0 ? void 0 : a.salesPageIds ? [...a.salesPageIds].sort() : null, channels: [...a.channels].sort(), rules: a.rules };
  let out;
  try {
    out = await rollingCached(norm);
  } catch {
    out = await rollingFromDb(norm);
  }
  return { wt: new Set(out.wt), order: new Set(out.order), meta: out.meta };
}
async function loadRollingWinByMarket(a) {
  const base = { channels: a.channels, rules: a.rules, today: a.today, salesPageIds: a.pageIds };
  if (a.market !== "all") return loadRollingWin({ ...base, pageIds: idsOf(a, a.market) });
  const [all, vn, intl] = await Promise.all([
    loadRollingWin({ ...base, pageIds: a.pageIds }),
    loadRollingWin({ ...base, pageIds: idsOf(a, "vn") }),
    loadRollingWin({ ...base, pageIds: idsOf(a, "intl") })
  ]);
  return {
    wt: union(vn.wt, intl.wt),
    order: all.order,
    meta: { ...all.meta, trafficReady: all.meta.trafficReady && vn.meta.trafficReady && intl.meta.trafficReady }
  };
}
async function loadLaunchWinFlagsByMarket(a) {
  const { pageIds: _p, poolIds: _o, markets: _m, market: _k, ...rest } = a;
  void _p;
  void _o;
  void _m;
  void _k;
  const sp = { ...rest, salesPageIds: a.pageIds };
  if (a.market !== "all") return loadLaunchWinFlags({ ...sp, pageIds: idsOf(a, a.market) });
  const [all, vn, intl] = await Promise.all([
    loadLaunchWinFlags({ ...sp, pageIds: a.pageIds }),
    loadLaunchWinFlags({ ...sp, pageIds: idsOf(a, "vn") }),
    loadLaunchWinFlags({ ...sp, pageIds: idsOf(a, "intl") })
  ]);
  return { wt: union(vn.wt, intl.wt), order: all.order };
}
var DAY6, addDays3, vnDay3, cached5, rollingCached, idsOf, union;
var init_spu_winflags = __esm({
  "src/lib/spu-winflags.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    init_daily_sales();
    init_spu_alias();
    init_db_gate();
    init_vn_date();
    DAY6 = 864e5;
    addDays3 = (d, n) => new Date(Date.parse(d) + n * DAY6).toISOString().slice(0, 10);
    vnDay3 = (iso) => VN_DAY_FMT.format(new Date(iso));
    cached5 = unstable_cache(async (a) => computeFromDb(a), ["spu-winflags", "v3"], { tags: [TAG.spuData], revalidate: 21600 });
    rollingCached = unstable_cache(async (a) => {
      const r = await rollingFromDb(a);
      if (!r.meta.trafficReady) throw new Error("spu_traffic_gain ch\u01B0a t\xEDnh \u0111\u01B0\u1EE3c");
      return r;
    }, ["spu-rollingwin", "v2"], { tags: [TAG.spuData], revalidate: 21600 });
    idsOf = (a, m) => (a.pageIds ?? a.poolIds).filter((id) => (a.markets[id] ?? "vn") === m);
    union = (x, y) => /* @__PURE__ */ new Set([...x, ...y]);
  }
});

// packages/ncptsp-core/entries/rnd.handlers.ts
var rnd_handlers_exports = {};
__export(rnd_handlers_exports, {
  localRndDashboardPage: () => localRndDashboardPage,
  localRndDetailPage: () => localRndDetailPage,
  localRndKanbanPage: () => localRndKanbanPage,
  localRndMilestonePage: () => localRndMilestonePage,
  localRndNewPage: () => localRndNewPage,
  localRndSettingsPage: () => localRndSettingsPage,
  localRndStatsPage: () => localRndStatsPage,
  localRndTestCodesPage: () => localRndTestCodesPage,
  localRndWorkspacePage: () => localRndWorkspacePage
});
module.exports = __toCommonJS(rnd_handlers_exports);

// src/lib/rnd-stats-page.ts
init_server_only();
init_data();
init_pipeline();
function monthRange(m) {
  const [y, mo] = m.split("-").map(Number);
  return [`${m}-01`, `${m}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0")}`];
}
async function localRndStatsPage(_user, sp) {
  const month = sp.month ?? "";
  const all = month === "all";
  const m = !all && /^\d{4}-\d{2}$/.test(month) ? month : todayVN().slice(0, 7);
  const [from, to] = all ? ["2020-01-01", todayVN()] : monthRange(m);
  const stats = await pipelineStats(from, to);
  return { month: m, all, from, to, stats };
}

// src/lib/rnd-test-codes-page.ts
init_server_only();
init_session_worker();

// src/lib/test-codes.ts
init_server_only();
init_admin();
init_session_worker();
init_tags();
init_code_links();

// src/lib/test-codes-shared.ts
init_tags();
var TEST_CATEGORIES = Object.entries(TEST_CATEGORY_NAMES).map(([key, name]) => ({ key, label: name.replace(/ test$/i, "") }));

// src/lib/test-codes.ts
var STANDARD = /^T[1-9]\d{4}$/i;
var codeOf = (cat, n) => `T${cat}${String(n).padStart(4, "0")}`;
async function maxNumbers() {
  const { data, error } = await sb.rnd().from("products").select("code").like("code", "T%");
  if (error) throw error;
  const max = {};
  for (const r of data ?? []) {
    const p = parseTestCode(String(r.code));
    if (p && !p.legacy && !STANDARD.test(String(r.code))) continue;
    if (p && p.legacy && !/^T[A-Z]{1,2}\d{1,5}$/i.test(String(r.code))) continue;
    if (p && !(p.legacy && String(r.code).length < 6)) max[p.cat] = Math.max(max[p.cat] ?? 0, p.num);
  }
  return max;
}
async function peekNextCodes() {
  const max = await maxNumbers();
  return Object.fromEntries(TEST_CATEGORIES.map((c) => [c.key, codeOf(c.key, (max[c.key] ?? 0) + 1)]));
}
async function listTestCodes() {
  const { data, error } = await sb.rnd().from("products").select("id, code, name, description, created_at, created_by, stage").like("code", "T%").order("created_at", { ascending: false }).limit(2e3);
  if (error) throw error;
  const rows = (data ?? []).filter((p) => {
    const t = parseTestCode(p.code);
    return t && !t.legacy && !!p.created_by;
  });
  const codes = rows.map((p) => p.code);
  const linkRows = await loadCodeLinks();
  const [names, { data: evs }, { data: livePosts }] = await Promise.all([
    profileNames(rows.map((p) => p.created_by)),
    codes.length ? sb.rnd().from("evaluations").select("code, result, first_post_date, metrics").in("code", codes) : { data: [] },
    // Số video / lượt xem ĐỌC TRỰC TIẾP từ bài đăng đã gắn mã (lần đánh giá tự động chạy vài lần mỗi ngày nên mã mới đăng video có thể chưa có dòng đánh giá → trước đây báo "chưa lên video" dù đã có video)
    codes.length ? sb.social().from("posts").select("product_codes, views, kind, published_at").overlaps("product_codes", codes).in("kind", ["video", "reel"]) : { data: [] }
  ]);
  const live = /* @__PURE__ */ new Map();
  for (const po of livePosts ?? []) for (const c of po.product_codes ?? []) {
    const cur = live.get(c) ?? { videos: 0, views: 0, first: null };
    cur.videos += 1;
    cur.views += Number(po.views ?? 0);
    const d = po.published_at ? String(po.published_at).slice(0, 10) : null;
    if (d && (!cur.first || d < cur.first)) cur.first = d;
    live.set(c, cur);
  }
  const ev = new Map((evs ?? []).map((e) => [e.code, e]));
  return rows.map((p) => {
    const e = ev.get(p.code);
    return {
      id: p.id,
      code: p.code,
      cat: parseTestCode(p.code).cat,
      name: p.name,
      note: p.description ?? null,
      createdAt: p.created_at,
      createdBy: p.created_by ? names.get(p.created_by) ?? null : null,
      result: e?.result ?? null,
      firstPost: e?.first_post_date ?? live.get(p.code)?.first ?? null,
      videos: Math.max(Number(e?.metrics?.videos ?? 0), live.get(p.code)?.videos ?? 0),
      views: Math.max(Number(e?.metrics?.views ?? 0), live.get(p.code)?.views ?? 0),
      stage: p.stage ?? null,
      links: linkRows.filter((l) => l.product_id === p.id).map((l) => ({ id: l.id, sku: l.sku_code, launch: l.launch_date }))
    };
  });
}

// src/lib/rnd-test-codes-page.ts
async function localRndTestCodesPage(user, _sp) {
  const [rows, next] = await Promise.all([listTestCodes(), peekNextCodes()]);
  return {
    rows,
    next,
    userName: user.full_name,
    canLink: isRndEditor(user) || user.role === "media"
  };
}

// src/lib/rnd-settings-page.ts
init_server_only();
init_pipeline();
init_session_worker();
async function localRndSettingsPage(user, _sp) {
  const options = await getRndOptions();
  return { options, canEdit: isRndEditor(user) };
}

// src/lib/rnd-new-page.ts
init_server_only();
init_pipeline();

// src/lib/rnd.ts
init_server_only();
init_next_cache();
init_admin();
init_daily_sales();

// src/lib/rnd-code-stats.ts
init_server_only();
init_admin();
init_paging();
var BATCH = 30;
var PARALLEL2 = 3;
var MissingFunction = class extends Error {
};
var isMissing = (e) => {
  const x = e;
  return x?.code === "42883" || x?.code === "PGRST202" || /could not find the function/i.test(x?.message ?? "");
};
var msg = (e) => e && typeof e === "object" && "message" in e ? String(e.message) : String(e);
async function runBatch(batch) {
  const call = () => sb.social().rpc("rnd_code_stats", { p_items: batch });
  const res = batch.length === 1 ? await withRetry(call) : await call();
  if (!res.error) return res.data ?? [];
  if (isMissing(res.error)) throw new MissingFunction();
  if (batch.length > 1 && isTimeout(res.error)) {
    console.warn(`[rnd_code_stats] l\xF4 ${batch.length} m\xE3 qu\xE1 h\u1EA1n (\u0111\u1EA7u l\xF4 ${batch[0].id}) \u2014 chia \u0111\xF4i th\u1EED l\u1EA1i`);
    const mid = batch.length >> 1;
    const [a, b] = await Promise.all([runBatch(batch.slice(0, mid)), runBatch(batch.slice(mid))]);
    return [...a, ...b];
  }
  console.error(`[rnd_code_stats] l\u1ED7i \u1EDF l\xF4 ${batch.length} m\xE3 (\u0111\u1EA7u l\xF4 ${batch[0].id}): ${msg(res.error)}`);
  throw new Error(`rnd_code_stats: ${msg(res.error)} (l\xF4 ${batch.length} m\xE3, \u0111\u1EA7u l\xF4 ${batch[0].id})`);
}
async function rndCodeStats(items) {
  if (!items.length) return /* @__PURE__ */ new Map();
  const payload = items.map((i) => ({ id: i.id, codes: [...new Set(i.codes.map((c) => c.toUpperCase()))].join(","), d_from: i.from ?? null, d_to: i.to ?? null }));
  const batches = [];
  for (let i = 0; i < payload.length; i += BATCH) batches.push(payload.slice(i, i + BATCH));
  const rows = [];
  try {
    for (let i = 0; i < batches.length; i += PARALLEL2) {
      for (const part of await Promise.all(batches.slice(i, i + PARALLEL2).map(runBatch))) rows.push(...part);
    }
  } catch (e) {
    if (e instanceof MissingFunction) return null;
    throw e;
  }
  const out = /* @__PURE__ */ new Map();
  for (const r of rows) {
    out.set(String(r.id), {
      first: r.first_day ?? null,
      posts: Number(r.posts ?? 0),
      videos: Number(r.videos ?? 0),
      views: Number(r.views ?? 0),
      viewers: Number(r.viewers ?? 0),
      reactions: Number(r.reactions ?? 0),
      comments: Number(r.comments ?? 0),
      shares: Number(r.shares ?? 0),
      clicks: Number(r.clicks ?? 0),
      topUrl: r.top_url ?? null
    });
  }
  return out;
}

// src/lib/rnd.ts
init_session_worker();

// src/lib/media.ts
init_server_only();
var import_cloudinary = require("cloudinary");
init_admin();

// src/lib/rnd-constants.ts
var RND_STATUS = {
  researching: "\u0110ang nghi\xEAn c\u1EE9u",
  testing: "\u0110ang test",
  ended: "K\u1EBFt th\xFAc test"
};
var RND_BUCKET = "rnd-images";

// src/lib/media.ts
var isCld = (path) => /(^|\/)cld-[^/]*$/.test(path);
var cfg = () => {
  import_cloudinary.v2.config({ secure: true });
  return import_cloudinary.v2.config();
};
var extOf = (path) => (path.match(/\.([a-z0-9]+)$/i)?.[1] ?? "jpg").toLowerCase();
var publicId = (path) => path.replace(/\.[^./]+$/, "");
var deliverExt = (path) => {
  const e = extOf(path);
  return e === "heic" || e === "heif" ? "jpg" : e;
};
function cloudinaryUrl(path, thumb = false) {
  cfg();
  return import_cloudinary.v2.url(publicId(path), {
    type: "authenticated",
    sign_url: true,
    secure: true,
    resource_type: "image",
    format: deliverExt(path),
    transformation: [thumb ? { width: 360, height: 360, crop: "fill", quality: "auto", fetch_format: "auto" } : { width: 2e3, crop: "limit", quality: "auto", fetch_format: "auto" }]
  });
}

// src/lib/rnd.ts
init_pipeline_constants();
init_code_links();
init_spu_rules();

// src/lib/eval/rules.ts
init_tags();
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

// src/lib/rnd.ts
init_kpi_constants();
init_vn_date();
async function currentResults(ids) {
  if (!ids.length) return /* @__PURE__ */ new Map();
  const { data } = await sb.rnd().from("current_decisions").select("product_id, result").in("product_id", ids);
  return new Map((data ?? []).map((d) => [d.product_id, d.result]));
}
async function listRndProducts(status) {
  const base = () => {
    let q = sb.rnd().from("products").select("*").not("code", "is", null);
    if (status && status in RND_STATUS) q = q.eq("status", status);
    return q;
  };
  const rows = await fetchAll((a, b) => base().order("updated_at", { ascending: false }).order("id").range(a, b));
  const [names, results] = await Promise.all([profileNames(rows.map((r) => r.created_by)), currentResults(rows.map((r) => r.id))]);
  return rows.map((p) => ({ ...p, code: p.code, created_by_name: p.created_by ? names.get(p.created_by) ?? null : null, confirmed_result: results.get(p.id) ?? null }));
}
async function getRndProduct(id) {
  const { data, error } = await sb.rnd().from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const results = await currentResults([id]);
  return { ...data, confirmed_result: results.get(id) ?? null };
}
async function getRndHistory(productId) {
  const { data, error } = await sb.rnd().from("product_events").select("id, action, changes, created_at, actor_id").eq("product_id", productId).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  const names = await profileNames(data.map((r) => r.actor_id));
  return data.map(({ actor_id, ...r }) => ({ ...r, actor: actor_id && names.has(actor_id) ? { full_name: names.get(actor_id) } : null }));
}
var SIGN_TTL = 6 * 3600;
var REUSE_MS = 5 * 36e5;
var signedCache = /* @__PURE__ */ new Map();
async function signImages(paths) {
  if (!paths.length) return {};
  const now = Date.now();
  const out = {};
  const missing = [];
  for (const p of paths) {
    const c = signedCache.get(p);
    if (c && now - c.at < REUSE_MS) out[p] = c.url;
    else missing.push(p);
  }
  for (const p of missing.filter(isCld)) out[p] = cloudinaryUrl(p);
  const legacy = missing.filter((p) => !isCld(p));
  if (legacy.length) {
    const { data, error } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrls(legacy, SIGN_TTL);
    if (error) {
      console.error("signImages:", error.message);
      return out;
    }
    for (const d of data) if (d.path && d.signedUrl) {
      out[d.path] = d.signedUrl;
      signedCache.set(d.path, { url: d.signedUrl, at: now });
    }
    if (signedCache.size > 2e4) {
      for (const [k, v] of signedCache) if (now - v.at >= REUSE_MS) signedCache.delete(k);
    }
  }
  return out;
}
var THUMB = { width: 360, height: 360, resize: "cover", quality: 70 };
var thumbCache = /* @__PURE__ */ new Map();
var sharedThumb = unstable_cache(async (path) => {
  const { data } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrl(path, SIGN_TTL, { transform: THUMB });
  return data?.signedUrl ?? null;
}, ["rnd-thumb-v1"], { revalidate: REUSE_MS / 1e3 });
async function signThumbs(paths) {
  const now = Date.now();
  const out = {};
  const missing = [];
  for (const p of paths) {
    if (isCld(p)) {
      out[p] = cloudinaryUrl(p, true);
      continue;
    }
    const c = thumbCache.get(p);
    if (c && now - c.at < REUSE_MS) out[p] = c.url;
    else missing.push(p);
  }
  for (let i = 0; i < missing.length; i += 16) {
    await Promise.all(missing.slice(i, i + 16).map(async (p) => {
      const url = await sharedThumb(p);
      if (url) {
        out[p] = url;
        thumbCache.set(p, { url, at: now });
      }
    }));
  }
  if (thumbCache.size > 2e4) {
    for (const [k, v] of thumbCache) if (now - v.at >= REUSE_MS) thumbCache.delete(k);
  }
  return out;
}
async function getFieldSuggestions() {
  const data = await fetchAll((a, b) => sb.rnd().from("products").select("line, category, material, stone").order("id").range(a, b));
  const pick = (k) => [...new Set((data ?? []).map((r) => r[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  return { line: pick("line"), category: pick("category"), material: pick("material"), stone: pick("stone") };
}
var DAY_MS3 = 864e5;
var vnToday = () => VN_DAY_FMT.format(/* @__PURE__ */ new Date());
var shift = (d, n) => new Date(Date.parse(d) + n * DAY_MS3).toISOString().slice(0, 10);
async function getCardStats(input) {
  const out = {};
  const products = input.filter((p) => !!p.code);
  if (!products.length) return out;
  const today = vnToday();
  const skuOf = /* @__PURE__ */ new Map();
  for (const l of await loadCodeLinks()) skuOf.set(l.test_code, [...skuOf.get(l.test_code) ?? [], l.sku_code]);
  const codesOf = (p) => [p.code.toUpperCase(), ...skuOf.get(p.code.toUpperCase()) ?? []];
  const codes = [...new Set(products.flatMap(codesOf))];
  for (const p of products) {
    out[p.code] = {
      since: null,
      days: null,
      posts: 0,
      videos: 0,
      views: 0,
      viewers: 0,
      reactions: 0,
      clicks: 0,
      ctr: null,
      qtyNet: 0,
      conversion: null,
      daily: Array(30).fill(0),
      trendPct: null
    };
  }
  const dbStats = await rndCodeStats(products.map((p) => ({ id: p.code, codes: codesOf(p), from: trafficFrom(p) ?? null })));
  let posts = [];
  if (dbStats) {
    for (const p of products) {
      const r = dbStats.get(p.code), s = out[p.code];
      if (r) {
        s.posts = r.posts;
        s.videos = r.videos;
        s.views = r.views;
        s.viewers = r.viewers;
        s.reactions = r.reactions;
        s.clicks = r.clicks;
        s.since = r.first;
      }
    }
  } else {
    posts = await fetchAll((a, b) => sb.social().from("posts").select("published_at, kind, product_codes, views, viewers, reactions, clicks").overlaps("product_codes", codes).order("id").range(a, b));
  }
  for (const post of posts) {
    const day = VN_DAY_FMT.format(new Date(post.published_at));
    for (const p of products) {
      if (!codesOf(p).some((c) => post.product_codes.includes(c))) continue;
      const from2 = trafficFrom(p);
      if (from2 && day < from2) continue;
      const s = out[p.code];
      s.posts += 1;
      if (post.kind === "video" || post.kind === "reel") s.videos += 1;
      s.views += Number(post.views);
      s.viewers += Number(post.viewers);
      s.reactions += Number(post.reactions);
      s.clicks += Number(post.clicks);
      if (!s.since || day < s.since) s.since = day;
    }
  }
  const salesCodes = (p) => skuOf.get(p.code.toUpperCase()) ?? [(p.sapo_code ?? p.code).toUpperCase()];
  const earliest = Object.values(out).map((s) => s.since).filter(Boolean).sort()[0];
  const from = earliest && earliest < shift(today, -29) ? earliest : shift(today, -29);
  const rows = await loadDailySales({ codes: [...new Set(products.flatMap(salesCodes))], from });
  for (const p of products) {
    const s = out[p.code], mine = salesCodes(p);
    const add = (date, qty) => {
      if (s.since && date >= s.since) s.qtyNet += qty;
      const idx = 29 - Math.round((Date.parse(today) - Date.parse(date)) / DAY_MS3);
      if (idx >= 0 && idx < 30) s.daily[idx] += qty;
    };
    for (const r of rows) {
      if (!mine.includes(r.code)) continue;
      add(r.date, r.qty_sold - r.qty_returned);
    }
    s.days = s.since ? Math.round((Date.parse(today) - Date.parse(s.since)) / DAY_MS3) + 1 : null;
    s.ctr = s.views > 0 ? s.clicks / s.views * 100 : null;
    s.conversion = s.viewers > 0 ? s.qtyNet / s.viewers * 100 : null;
    const last7 = s.daily.slice(23).reduce((a, b) => a + b, 0), prev7 = s.daily.slice(16, 23).reduce((a, b) => a + b, 0);
    s.trendPct = prev7 > 0 ? (last7 - prev7) / prev7 * 100 : last7 > 0 ? null : 0;
  }
  return out;
}
async function loadTrafficKpi() {
  return loadVideoWinRules();
}
function gradeVideo(raw, kpi) {
  const m = buildMetrics({ ...raw, qty_net: 0, posts: 1, videos: 1 });
  const checks = kpi.rules.length ? checkRules(kpi.rules, m) : [];
  const fmt2 = (v, metric) => v === null ? "\u2014" : KPI_METRICS[metric].unit === "%" ? `${v.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%` : Math.round(v).toLocaleString("vi-VN");
  return {
    trafficPass: kpi.rules.length ? rulesPass(checks, kpi.match) : null,
    kpiProgress: checks.length ? Math.round(100 * (kpi.match === "all" ? Math.min(...checks.map((c) => c.progress)) : Math.max(...checks.map((c) => c.progress)))) : null,
    kpiLines: checks.map((c) => `${c.pass ? "\u2713" : "\u25CB"} ${KPI_METRICS[c.metric].label} ${fmt2(c.actual, c.metric)} / ${c.op === "<=" ? "\u2264" : ""}${fmt2(c.target, c.metric)}`)
  };
}
async function getProductVideos(p) {
  if (!p.code) return [];
  const skus = (await loadCodeLinks()).filter((l) => l.test_code === p.code.toUpperCase()).map((l) => l.sku_code);
  const code = p.code.toUpperCase();
  const { data, error } = await sb.social().from("posts").select("id, channel_id, published_at, message, permalink_url, thumbnail_url, views, viewers, reactions, clicks, comments, shares, kind, product_codes").overlaps("product_codes", [code, ...skus]).in("kind", ["video", "reel"]).order("published_at", { ascending: false }).limit(60);
  if (error) throw error;
  const kpi = await loadTrafficKpi();
  const from = trafficFrom(p);
  const day = (iso) => VN_DAY_FMT.format(new Date(iso));
  return (data ?? []).filter((x) => !from || day(x.published_at) >= from).map((x) => ({
    id: x.id,
    channel_id: x.channel_id,
    published_at: x.published_at,
    message: x.message ?? null,
    permalink_url: x.permalink_url ?? null,
    thumbnail_url: x.thumbnail_url ?? null,
    views: Number(x.views ?? 0),
    reactions: Number(x.reactions ?? 0),
    comments: x.comments === null ? null : Number(x.comments),
    shares: x.shares === null ? null : Number(x.shares),
    ...gradeVideo({ views: Number(x.views ?? 0), viewers: Number(x.viewers ?? 0), reactions: Number(x.reactions ?? 0), clicks: Number(x.clicks ?? 0) }, kpi)
  }));
}

// src/lib/rnd-new-page.ts
async function localRndNewPage(user, sp) {
  const code = sp.code ?? "";
  const [suggestions, teams] = await Promise.all([getFieldSuggestions(), getTeams(true)]);
  return { code, declare: !!code, suggestions, teams, teamId: user.team_id };
}

// src/lib/rnd-workspace-page.ts
init_server_only();

// src/lib/rnd-workspace.ts
init_server_only();
init_session_worker();
init_pipeline_constants();

// src/lib/order-cost.ts
var orderMakeCost = (o2) => Number(o2.cost ?? 0) * (o2.qty && o2.qty > 0 ? Number(o2.qty) : 1);
var orderOtherCost = (o2) => Number(o2.cost_other ?? 0);
var orderCost = (o2) => orderMakeCost(o2) + orderOtherCost(o2);

// src/lib/rnd-tables.ts
init_server_only();
init_admin();
init_daily_sales();
init_roles();
init_session_worker();
init_pipeline();
init_pipeline_constants();
init_rnd_options();

// src/lib/eval/data.ts
init_server_only();
init_admin();
init_paging();
var STATUS_TEXT = { pass: "\u0110\u1EA1t", partial: "G\u1EA7n \u0111\u1EA1t", weak: "Y\u1EBFu", not_enough: "Ch\u01B0a \u0111\u1EE7 d\u1EEF li\u1EC7u" };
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
async function getEvaluation(code) {
  const { data, error } = await sb.rnd().from("evaluations").select("*").eq("code", code.toUpperCase()).maybeSingle();
  if (error) throw error;
  return data;
}
async function getEvaluationsByProduct(ids) {
  if (!ids.length) return {};
  const rows = await inChunks(ids, (c) => sb.rnd().from("evaluations").select("*").in("product_id", c));
  return Object.fromEntries(rows.map((e) => [e.product_id, e]));
}

// src/lib/rnd-score.ts
init_server_only();
init_admin();
init_session_worker();

// src/lib/rnd-score-calc.ts
var DEFAULT_SCORE_CFG = {
  pass: 70,
  fatal: 2,
  minScorers: 2,
  spread: 2,
  criteria: [
    { id: "c1", name: "S\u1EE9c h\xFAt th\u1ECB gi\xE1c & Trend Social", weight: 25, guide: ["M\u1EABu c\u0169, kh\xF4ng b\u1EAFt m\u1EAFt.", "B\u1EAFt m\u1EAFt v\u1EEBa ph\u1EA3i.", "M\u1EABu \u0111ang c\u1EF1c HOT tr\xEAn Douyin/TikTok, b\u1EAFt s\xE1ng t\u1ED1t, sinh ra \u0111\u1EC3 l\xE0m clip ng\u1EAFn viral."] },
    { id: "c2", name: "\u0110\u1ED9 t\u01B0\u01A1i c\u1EE7a Trend & \u0110\u1ED9 b\xE3o h\xF2a", weight: 20, guide: ["M\u1EABu \u0111\xE3 b\xE3o h\xF2a (Shopee b\xE1n tr\xE0n lan, gi\xE1 t\u1EE5t th\u1EA3m h\u1EA1i).", "\u0110\xE3 c\xF3 v\xE0i shop b\xE1n.", "Trend m\u1EDBi n\u1ED5i 1-2 tu\u1EA7n, \xEDt shop Vi\u1EC7t Nam b\xE1n, d\u01B0 \u0111\u1ECBa khai th\xE1c c\xF2n r\u1EA5t d\xE0i."] },
    { id: "c3", name: "T\xEDn hi\u1EC7u nhu c\u1EA7u (Data Source)", weight: 20, guide: ["Ch\u1EC9 th\xEDch c\u1EA3m t\xEDnh.", "C\xF3 l\u01B0\u1EE3t t\u01B0\u01A1ng t\xE1c v\u1EEBa ph\u1EA3i.", "C\xF3 d\u1EEF li\u1EC7u th\u1EADt: l\u01B0\u1EE3t view/b\xE1n \u1EDF ngu\u1ED3n g\u1ED1c c\u1EF1c cao, comment h\u1ECFi mua d\u1ED3n d\u1EADp."] },
    { id: "c4", name: "Bi\xEAn l\u1EE3i nhu\u1EADn & C\u1EA1nh tranh gi\xE1", weight: 15, guide: ["Gi\xE1 ngu\u1ED3n cao, kh\xF4ng th\u1EC3 c\u1EA1nh tranh.", "Bi\xEAn an to\xE0n 45-50%.", "Gi\xE1 v\u1ED1n \u01B0\u1EDBc t\xEDnh <= 40-45% gi\xE1 b\xE1n, bi\xEAn g\u1ED9p d\xE0y, d\u01B0 \u0111\u1ECBa ch\u1EA1y Ads/Social t\u1ED1t."] },
    { id: "c5", name: "R\u1EE7i ro b\u1EA3n quy\u1EC1n & Th\u01B0\u01A1ng hi\u1EC7u", weight: 10, guide: ["Tr\xF9ng logo/nh\xE2n v\u1EADt b\u1EA3n quy\u1EC1n l\u1EDBn (Disney, Chanel...) \u2192 LO\u1EA0I NGAY.", "C\u1EA7n tinh ch\u1EC9nh nh\u1EB9.", "M\u1EABu th\u1EDDi trang \u0111\u1EA1i ch\xFAng, d\u1EC5 d\xE0ng tinh ch\u1EC9nh 1 chi ti\u1EBFt \u0111\u1EC3 n\xE9 b\u1EA3n quy\u1EC1n \u1EDF F2."] },
    { id: "c6", name: "Kh\u1EA3 thi l\xE0m m\u1EABu nhanh", weight: 10, guide: ["K\u1EBFt c\u1EA5u qu\xE1 ph\u1EE9c t\u1EA1p, x\u01B0\u1EDFng kh\xF4ng th\u1EC3 l\xE0m m\u1EABu trong 3-5 ng\xE0y.", "C\u1EA7n th\u1EE3 tay ngh\u1EC1 kh\xE1.", "K\u1EBFt c\u1EA5u c\u01A1 b\u1EA3n, x\u01B0\u1EDFng ra m\u1EABu c\u1EF1c nhanh (3-5 ng\xE0y)."] }
  ]
};
function mergeScoreCfg(saved) {
  const d = DEFAULT_SCORE_CFG;
  const s = saved && typeof saved === "object" ? saved : {};
  const num3 = (v, def, min, max) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : def;
  const byId = new Map((Array.isArray(s.criteria) ? s.criteria : []).filter((c) => c && typeof c.id === "string").map((c) => [c.id, c]));
  return {
    pass: num3(s.pass, d.pass, 1, 100),
    fatal: num3(s.fatal, d.fatal, 0, 5),
    minScorers: Math.round(num3(s.minScorers, d.minScorers, 1, 10)),
    spread: num3(s.spread, d.spread, 1, 5),
    criteria: d.criteria.map((c) => {
      const o2 = byId.get(c.id);
      return {
        id: c.id,
        name: typeof o2?.name === "string" && o2.name.trim() ? o2.name.trim() : c.name,
        weight: num3(o2?.weight, c.weight, 0, 100),
        guide: Array.isArray(o2?.guide) && o2.guide.length === 3 && o2.guide.every((g) => typeof g === "string") ? o2.guide : c.guide
      };
    })
  };
}
var totalWeight = (cfg2) => cfg2.criteria.reduce((n, c) => n + c.weight, 0) || 100;
var scoreTotal = (scores, cfg2) => Math.round(cfg2.criteria.reduce((n, c) => n + c.weight * (Number(scores[c.id]) || 0) / 5, 0) / totalWeight(cfg2) * 100 * 100) / 100;
function verdictOf(scores, cfg2, fatalFlag = false) {
  const total = scoreTotal(scores, cfg2);
  const fatalIds = cfg2.criteria.filter((c) => (Number(scores[c.id]) || 0) < cfg2.fatal).map((c) => c.id);
  const reasons = [];
  if (total < cfg2.pass) reasons.push(`T\u1ED5ng ${fmt(total)} < ${cfg2.pass} \u0111i\u1EC3m`);
  for (const id of fatalIds) reasons.push(`${cfg2.criteria.find((c) => c.id === id).name} d\u01B0\u1EDBi ${cfg2.fatal} \u0111i\u1EC3m (\u0111i\u1EC3m li\u1EC7t)`);
  if (fatalFlag) reasons.push("C\xF3 ng\u01B0\u1EDDi t\xEDch \u201CLo\u1EA1i ngay\u201D (b\u1EA3n quy\u1EC1n)");
  return { total, passed: reasons.length === 0, fatalIds, reasons };
}
function combine(cards, cfg2) {
  if (!cards.length) return null;
  const avg = Object.fromEntries(cfg2.criteria.map((c) => [c.id, Math.round(cards.reduce((n, k) => n + (Number(k.scores[c.id]) || 0), 0) / cards.length * 100) / 100]));
  return { ...verdictOf(avg, cfg2, cards.some((k) => k.fatal)), n: cards.length, avg };
}
var fmt = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

// src/lib/rnd-score.ts
var SCORE_KEY = "rnd_scorecard";
async function loadScoreCfg() {
  const { data } = await sb.core().from("settings").select("value").eq("key", SCORE_KEY).maybeSingle();
  return mergeScoreCfg(data?.value);
}
async function loadCards(productIds) {
  let q = sb.rnd().from("scorecards").select("product_id, scorer_id, scores, notes, fatal, total, updated_at");
  if (productIds) q = q.in("product_id", productIds.length ? productIds : ["00000000-0000-0000-0000-000000000000"]);
  const { data, error } = await q;
  if (error) return null;
  return data ?? [];
}
var canSeeScore = (user, teamId, cards) => canApprove(user, teamId) || cards.some((c) => c.scorer_id === user.id);
function rowScoreFor(user, teamId, cards, cfg2) {
  const mine = cards.some((c) => c.scorer_id === user.id);
  const seen = canSeeScore(user, teamId, cards);
  const all = combine(cards, cfg2);
  return {
    score: seen && all ? all.total : null,
    row: {
      n: cards.length,
      mine,
      min: cfg2.minScorers,
      passed: seen && all && cards.length >= cfg2.minScorers ? all.passed : null,
      bypass: user.role === "admin",
      block: seen && !!all && cards.length >= cfg2.minScorers && !all.passed && user.role !== "admin"
    }
  };
}

// src/lib/rnd-tables.ts
init_kpi_constants();
init_vn_date();
var DAY3 = 864e5;
var vnDate2 = (iso) => VN_DAY_FMT.format(new Date(iso));
var days = (from, to) => from ? Math.max(0, Math.round((Date.parse((to ?? (/* @__PURE__ */ new Date()).toISOString()).slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY3)) : null;
var kpiLines = (e) => e.checks.flatMap((g) => g.items.map((c) => {
  const m = KPI_METRICS[c.metric];
  const f = (v) => v === null ? "\u2014" : m?.unit === "%" ? `${(v * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%` : v.toLocaleString("vi-VN", { maximumFractionDigits: 0 });
  return `${c.pass ? "\u2713" : "\u25CB"} ${m?.label ?? c.metric} ${f(c.actual)} / ${c.op === "<=" ? "\u2264" : ""}${f(c.target)}`;
})).join("\n");
async function loadContext(user) {
  const [{ data: items, error }, { data: design }, { data: orders }, { data: media }, { data: evCodes }, people, teams, options, scoreCards, scoreCfg] = await Promise.all([
    sb.rnd().from("products").select("*").not("stage", "is", null).order("created_at", { ascending: false }),
    sb.rnd().from("design_tasks").select("*"),
    sb.rnd().from("sample_orders").select("*").order("created_at", { ascending: false }),
    sb.rnd().from("media_requests").select("*").order("created_at", { ascending: false }),
    sb.rnd().from("evaluations").select("code"),
    // mã đã có bài / video gắn mã = đã lên video
    getAllProfiles(),
    getTeams(),
    getRndOptions(),
    loadCards(),
    // bảng chấm điểm mẫu sưu tầm (null = chưa chạy migration 065)
    loadScoreCfg()
  ]);
  if (error) throw error;
  const products = items ?? [];
  const paths = [
    ...products.flatMap((p) => p.image_paths),
    ...(design ?? []).flatMap((d) => d.image_paths),
    ...(media ?? []).flatMap((m) => m.photo_paths)
  ];
  const unique = [...new Set(paths)];
  const [signed, thumbs] = await Promise.all([signImages(unique), signThumbs(unique)]);
  const imgs = (ps) => ps.filter((p) => signed[p]).map((p) => ({ path: p, url: signed[p], ...thumbs[p] ? { thumb: thumbs[p] } : {} }));
  const all = people.map((p) => ({ id: p.id, name: p.full_name, role: normalizeRole(p.role), active: p.is_active, team: p.team_id ?? null }));
  return {
    user,
    options,
    teams,
    scoreCards,
    scoreCfg,
    products,
    byId: new Map(products.map((p) => [p.id, p])),
    design: new Map((design ?? []).map((d) => [d.product_id, d])),
    orders: orders ?? [],
    media: media ?? [],
    posted: new Set((evCodes ?? []).map((e) => e.code)),
    imgs,
    people: all.map(({ id, name }) => ({ id, name })),
    peopleOf: (roles) => all.filter((p) => p.active && roles.includes(p.role)).map(({ id, name }) => ({ id, name })),
    // Thành viên của team PT Sản Phẩm (team phát triển sản phẩm = R&D): người phụ trách source ở bảng Hoàn thành mẫu
    rndTeamPeople: (() => {
      const t = teams.find((x) => x.name === RND_TEAM_NAME)?.id;
      return all.filter((p) => p.active && !!t && p.team === t).map(({ id, name }) => ({ id, name }));
    })(),
    teamPeople: teams.map((t) => ({ id: t.id, name: t.name })),
    productPick: products.filter((p) => p.stage !== "p0" && !p.killed_at).map((p) => ({ id: p.id, name: `${p.st_code} \xB7 ${p.name}` }))
  };
}
var editable = (c) => ({ ...c, editable: true });
function phaseOf(ctx, p) {
  if (p.killed_at) return "\u0110\xE3 h\u1EE7y";
  if (p.stage === "p0") return "P0 \xB7 Danh s\xE1ch s\u01B0u t\u1EA7m";
  if (p.stage === "p1") return "P1 \xB7 Ch\u1EDD s\u1EA3n xu\u1EA5t";
  const done = flagged(ctx.options.order_status, "done");
  const mine = ctx.media.filter((m) => m.product_id === p.id);
  const hand = mine.filter((m) => !isCraftOnly(m.request_type));
  const src = hand.length ? hand : mine;
  let stage = p.stage;
  if (stage === "p2" && ctx.orders.some((o2) => o2.product_id === p.id && done.includes(normOrderStatus(o2.status)))) stage = "p3";
  if (stage === "p3" && src.length && src.every((m) => m.status === "done" || m.approval === "pass")) stage = "p4";
  if (stage === "p2") {
    const cancelled = flagged(ctx.options.order_status, "cancel"), draft = draftStatuses(ctx.options.order_status);
    const live = ctx.orders.filter((o2) => o2.product_id === p.id && !cancelled.includes(o2.status));
    if (ctx.design.get(p.id)?.status !== "done" && !live.length) return "P2 \xB7 \u0110ang v\u1EBD 3D";
    if (!live.length || live.every((o2) => draft.includes(normOrderStatus(o2.status)))) return "P2 \xB7 Ch\u1EDD \u0111\u1EB7t h\xE0ng";
    return "P2 \xB7 \u0110ang s\u1EA3n xu\u1EA5t";
  }
  if (stage === "p3") return "P3 \xB7 Ch\u01B0a quay source";
  if (stage === "p4") return p.code && ctx.posted.has(p.code) ? "P4 \xB7 \u0110\xE3 l\xEAn video" : "P4 \xB7 Ch\u01B0a l\xEAn video";
  if (p.stage === "p5") return "P5 \xB7 Win";
  return "P6 \xB7 Th\u01B0\u01A1ng m\u1EA1i ho\xE1";
}
var stCol = { key: "st_code", label: "M\xE3 ST", type: "text", width: 110, hint: "M\xE3 s\u01B0u t\u1EA7m \u2014 do h\u1EC7 th\u1ED1ng c\u1EA5p khi th\xEAm m\u1EABu, theo m\u1EABu su\u1ED1t quy tr\xECnh (kh\xE1c m\xE3 SPU ch\u1EC9 c\xF3 khi m\u1EABu l\xEAn b\xE1n)" };
var phaseCol = { key: "phase", label: "Giai \u0111o\u1EA1n hi\u1EC7n t\u1EA1i", type: "badge", options: PHASE_OPTS, width: 180, hint: "M\u1EABu \u0111ang \u1EDF b\u01B0\u1EDBc n\xE0o c\u1EE7a c\u1EA3 quy tr\xECnh (P0 \u2192 P6) \u2014 gi\u1ED1ng nhau \u1EDF m\u1ECDi b\u1EA3ng; d\xF9ng \u0111\u1EC3 l\u1ECDc m\u1EABu \u0111ang \u1EDF b\u01B0\u1EDBc n\xE0y" };
var lookup = (c) => ({ ...c, lookup: true });
var PRODUCT_EDIT = ["team", "name", "images", "ref_url", "material", "stone", "group"];
var canWorkOn = (u, p) => isRndEditor(u) || p.created_by === u.id;
var START_LABEL = "B\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t";
var CANCEL_LABEL = "H\u1EE7y";
var START_OPTS = [{ value: "Ch\u1EDD s\u1EA3n xu\u1EA5t", color: 3 }, { value: START_LABEL, color: 2 }, { value: CANCEL_LABEL, color: 8 }];
function approvedTable(ctx) {
  const { user } = ctx;
  const cols = [
    stCol,
    phaseCol,
    editable({ key: "start", label: "Tr\u1EA1ng th\xE1i", type: "select", options: START_OPTS, width: 150, action: true, hint: "Ch\u1ECDn \u201CB\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t\u201D \u2192 m\u1EABu sang P2 (c\xF4ng \u0111o\u1EA1n \u0111\u1EA7u: V\u1EBD 3D); ch\u1ECDn \u201CH\u1EE7y\u201D \u2192 d\u1EEBng m\u1EABu" }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 240 }),
    { key: "approved_at", label: "Ng\xE0y duy\u1EC7t m\u1EABu ST", type: "date", hint: "Ng\xE0y m\u1EABu \u0111\u01B0\u1EE3c duy\u1EC7t \u1EDF b\u01B0\u1EDBc s\u01B0u t\u1EA7m (P0)" },
    { key: "waiting", label: "Ch\u1EDD", type: "number", suffix: " ng\xE0y", width: 90, hint: "S\u1ED1 ng\xE0y \u0111\xE3 duy\u1EC7t m\xE0 ch\u01B0a b\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t" },
    editable({ key: "product_group", label: "Nh\xF3m SP", type: "select", options: GROUP_OPTS, width: 110, hint: "Nh\u1EABn / d\xE2y chuy\u1EC1n / l\u1EAFc\u2026 \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc v\xE0 gom nh\xF3m b\xE1o c\xE1o" }),
    editable({ key: "material", label: "Ch\u1EA5t li\u1EC7u", type: "select", options: ctx.options.material, width: 130 }),
    editable({ key: "stone", label: "Lo\u1EA1i \u0111\xE1", type: "multi", options: ctx.options.stone }),
    editable({ key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 130 }),
    { key: "created_by", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi th\xEAm m\u1EABu v\xE0o danh s\xE1ch s\u01B0u t\u1EA7m (P0)" }
  ];
  const rows = ctx.products.filter((p) => p.stage && p.stage !== "p0").map((p) => ({
    id: p.id,
    href: `/rnd/${p.id}`,
    muted: !!p.killed_at,
    edit: p.stage === "p1" && !p.killed_at && (isRndEditor(user) || p.created_by === user.id || canApprove(user, p.team_id)) ? ["start"] : [],
    cells: {
      phase: phaseOf(ctx, p),
      // mẫu đã đi tiếp = đã bắt đầu sản xuất; đang ở bước nào xem cột Giai đoạn hiện tại
      st_code: p.st_code,
      start: p.killed_at ? CANCEL_LABEL : p.stage === "p1" ? "Ch\u1EDD s\u1EA3n xu\u1EA5t" : START_LABEL,
      images: ctx.imgs(p.image_paths),
      images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
      name: p.name,
      approved_at: p.approved_at,
      waiting: p.stage === "p1" ? days(p.approved_at, null) : null,
      product_group: p.product_group ? PRODUCT_GROUPS[p.product_group] : null,
      material: p.material,
      stone: p.stone,
      team_id: p.team_id,
      created_by: p.created_by
    }
  }));
  return { cols, rows };
}
function collectionTable(ctx) {
  const { user, options: o2 } = ctx;
  const cols = [
    stCol,
    editable({ key: "approval", label: "Duy\u1EC7t m\u1EABu ST", type: "select", options: APPROVAL_OPTS, width: 130, action: true, noteKey: "approval_note" }),
    editable({ key: "approved_at", label: "Ng\xE0y duy\u1EC7t m\u1EABu ST", type: "date", hint: "Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team s\u1EEDa \u0111\u01B0\u1EE3c (m\u1EABu \u0111\xE3 duy\u1EC7t)" }),
    editable({ key: "created_at", label: "Ng\xE0y ST", type: "date", hint: "Ng\xE0y s\u01B0u t\u1EA7m \u2014 c\u0169ng l\xE0 m\u1ED1c b\u1EAFt \u0111\u1EA7u t\xEDnh traffic c\u1EE7a m\u1EABu" }),
    editable({ key: "ref_url", label: "Link video/s\u1EA3n ph\u1EA9m", type: "link" }),
    editable({ key: "ref_platform", label: "Ngu\u1ED3n", type: "select", options: o2.ref_platform, width: 120 }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 240 }),
    editable({ key: "ref_metrics", label: "Ch\u1EC9 s\u1ED1", type: "longtext", width: 170 }),
    editable({ key: "price_ref", label: "Gi\xE1 tham kh\u1EA3o", type: "money" }),
    editable({ key: "source_status", label: "Source", type: "select", options: o2.source_status, width: 130 }),
    editable({ key: "line", label: "D\xF2ng SP", type: "multi", options: o2.line }),
    editable({ key: "product_group", label: "Nh\xF3m SP", type: "select", options: GROUP_OPTS, width: 110, hint: "Nh\u1EABn / d\xE2y chuy\u1EC1n / l\u1EAFc\u2026 \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc v\xE0 gom nh\xF3m b\xE1o c\xE1o" }),
    editable({ key: "material", label: "Ch\u1EA5t li\u1EC7u", type: "select", options: o2.material, width: 130 }),
    editable({ key: "stone", label: "Lo\u1EA1i \u0111\xE1", type: "multi", options: o2.stone }),
    phaseCol,
    { key: "created_by", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi th\xEAm m\u1EABu v\xE0o danh s\xE1ch s\u01B0u t\u1EA7m (P0)" },
    editable({ key: "expected_cost", label: "Gi\xE1 v\u1ED1n d\u1EF1 ki\u1EBFn", type: "money", sum: true }),
    editable({ key: "expected_price", label: "Gi\xE1 b\xE1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "kill_reason", label: "L\xFD do kill", type: "select", options: o2.kill_reason, width: 150 }),
    { key: "sample_received", label: "Ng\xE0y ra m\u1EABu", type: "date" },
    { key: "sample_days", label: "Th\u1EDDi gian ra m\u1EABu", type: "number", suffix: " ng\xE0y", width: 120 },
    editable({ key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 130 }),
    lookup({ key: "code", label: "SPU", type: "text", width: 100 }),
    ...ctx.scoreCards ? [lookup({ key: "score", label: "\u0110i\u1EC3m", type: "number", width: 80, hint: "\u0110i\u1EC3m ch\u1EA5m BM23 (thang 100, trung b\xECnh c\xE1c ng\u01B0\u1EDDi ch\u1EA5m). Ch\u1EA5m m\xF9: ch\u1EC9 th\u1EA5y khi b\u1EA1n \u0111\xE3 ch\u1EA5m (Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team lu\xF4n th\u1EA5y)" })] : []
  ];
  const cardsOf = /* @__PURE__ */ new Map();
  for (const c of ctx.scoreCards ?? []) {
    const l = cardsOf.get(c.product_id);
    if (l) l.push(c);
    else cardsOf.set(c.product_id, [c]);
  }
  const rows = ctx.products.map((p) => {
    const sc = ctx.scoreCards && p.stage === "p0" ? rowScoreFor(user, p.team_id, cardsOf.get(p.id) ?? [], ctx.scoreCfg) : null;
    const received = ctx.orders.filter((x) => x.product_id === p.id && x.received_at).map((x) => x.received_at).sort()[0] ?? null;
    const own = isRndEditor(user) || p.created_by === user.id;
    const approver = canApprove(user, p.team_id);
    const edit = own ? approver || isRndEditor(user) ? "all" : cols.filter((c) => c.editable && c.key !== "approved_at").map((c) => c.key) : approver ? ["approval", "kill_reason", "approved_at"] : [];
    return {
      id: p.id,
      href: `/rnd/${p.id}`,
      muted: !!p.killed_at,
      edit,
      del: canDeleteProduct(user, p),
      ...sc ? { score: sc.row } : {},
      cells: {
        score: sc ? sc.score : null,
        st_code: p.st_code,
        approval: p.approval ? APPROVAL_TO_LABEL[p.approval] : null,
        approved_at: p.approved_at,
        created_at: p.created_at,
        ref_url: p.ref_url,
        ref_platform: p.ref_platform,
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        name: p.name,
        ref_metrics: p.ref_metrics,
        price_ref: p.price_ref,
        source_status: p.source_status ?? null,
        line: p.line,
        product_group: p.product_group ? PRODUCT_GROUPS[p.product_group] : null,
        material: p.material,
        stone: p.stone,
        phase: phaseOf(ctx, p),
        created_by: p.created_by,
        expected_cost: p.expected_cost,
        expected_price: p.expected_price,
        kill_reason: p.killed_at ? p.kill_reason : null,
        sample_received: received,
        sample_days: received ? days(p.approved_at, received) : null,
        team_id: p.team_id,
        code: p.code
      }
    };
  });
  return { cols, rows };
}
function designTable(ctx) {
  const { user } = ctx;
  const designers = ctx.peopleOf(["design3d", "rnd", "admin"]);
  const cols = [
    stCol,
    phaseCol,
    editable({ key: "team", label: "Team", type: "person", people: ctx.teamPeople, width: 120, hint: "Team ph\u1EE5 tr\xE1ch m\u1EABu (s\u1EEDa \u1EDF \u0111\xE2y s\u1EBD \u0111\u1ED5i cho m\u1ECDi b\u1EA3ng)" }),
    editable({ key: "received", label: "Ng\xE0y nh\u1EADn vi\u1EC7c v\u1EBD 3D", type: "datetime", hint: "Th\u1EDDi \u0111i\u1EC3m m\u1EABu \u0111\u01B0\u1EE3c chuy\u1EC3n sang b\u01B0\u1EDBc v\u1EBD 3D (t\u1EF1 ghi khi m\u1EABu v\xE0o P2)" }),
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    editable({ key: "ref_url", label: "Link m\u1EABu tham kh\u1EA3o", type: "link", hint: "Link \u1EA3nh / video m\u1EABu g\u1ED1c ng\u01B0\u1EDDi s\u01B0u t\u1EA7m \u0111\u01B0a v\xE0o \u2014 d\xF9ng l\xE0m tham chi\u1EBFu khi v\u1EBD" }),
    editable({ key: "images_3d", label: "\u1EA2nh 3D", type: "images", imageKind: "design", hint: "\u1EA2nh b\u1EA3n v\u1EBD 3D do ng\u01B0\u1EDDi v\u1EBD t\u1EA3i l\xEAn \u2014 d\xF9ng l\xE0m b\xECa th\u1EBB \u1EDF b\u1EA3ng n\xE0y" }),
    editable({ key: "file_url", label: "File 3D", type: "link", hint: "Link file thi\u1EBFt k\u1EBF 3D (ai c\u0169ng xem \u0111\u01B0\u1EE3c, d\xF9ng khi \u0111\u1EB7t x\u01B0\u1EDFng)" }),
    editable({ key: "assignee_id", label: "Ng\u01B0\u1EDDi v\u1EBD", type: "person", people: designers, hint: "Ng\u01B0\u1EDDi \u0111\u01B0\u1EE3c giao v\u1EBD 3D \u2014 ch\u1EC9 ng\u01B0\u1EDDi n\xE0y v\xE0 R&D s\u1EEDa \u0111\u01B0\u1EE3c \u1EA3nh / file / tr\u1EA1ng th\xE1i v\u1EBD" }),
    editable({ key: "draw_status", label: "Tr\u1EA1ng th\xE1i v\u1EBD 3D", type: "select", options: DRAW_OPTS, width: 140, hint: "Ti\u1EBFn \u0111\u1ED9 c\u1EE7a NG\u01AF\u1EDCI V\u1EBC: Ch\u01B0a v\u1EBD \u2192 \u0110ang v\u1EBD \u2192 Ho\xE0n th\xE0nh. Ch\u1ECDn Ho\xE0n th\xE0nh th\xEC chuy\u1EC3n sang ch\u1EDD duy\u1EC7t" }),
    editable({ key: "review", label: "Duy\u1EC7t 3D", type: "select", options: REVIEW_OPTS, width: 120, action: true, noteKey: "review_note", hint: "Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team duy\u1EC7t b\u1EA3n v\u1EBD. Ch\u1ECDn \u201C\u0110\u1EA1t\u201D \u2192 t\u1EF1 t\u1EA1o \u0111\u01A1n \u0111\u1EB7t m\u1EABu v\xE0 m\u1EABu sang b\u01B0\u1EDBc \u0110\u1EB7t h\xE0ng; \u201CS\u1EEDa l\u1EA1i\u201D \u2192 tr\u1EA3 v\u1EC1 ng\u01B0\u1EDDi v\u1EBD (b\u1EAFt bu\u1ED9c ghi l\xFD do)" }),
    editable({ key: "note", label: "Ghi ch\xFA", type: "longtext", width: 200, hint: "Ghi ch\xFA c\u1EE7a ng\u01B0\u1EDDi v\u1EBD v\u1EC1 b\u1EA3n thi\u1EBFt k\u1EBF" }),
    editable({ key: "review_note", label: "Nh\u1EADn x\xE9t duy\u1EC7t", type: "longtext", width: 200, hint: "L\xFD do ng\u01B0\u1EDDi duy\u1EC7t y\xEAu c\u1EA7u s\u1EEDa l\u1EA1i \u2014 ng\u01B0\u1EDDi v\u1EBD \u0111\u1ECDc \u1EDF \u0111\xE2y" }),
    editable({ key: "done_at", label: "Ng\xE0y ho\xE0n th\xE0nh 3D", type: "date", hint: "Ng\xE0y b\u1EA3n v\u1EBD \u0111\u01B0\u1EE3c duy\u1EC7t \u0110\u1EA1t" }),
    { key: "days", label: "Th\u1EDDi gian v\u1EBD", type: "number", suffix: " ng\xE0y", width: 110, hint: "T\u1EEB ng\xE0y nh\u1EADn vi\u1EC7c \u0111\u1EBFn ng\xE0y ho\xE0n th\xE0nh (ch\u01B0a xong: t\xEDnh t\u1EDBi h\xF4m nay)" },
    lookup({ key: "creator", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi th\xEAm m\u1EABu v\xE0o danh s\xE1ch s\u01B0u t\u1EA7m (P0) \u2014 kh\xE1c \u201CNg\u01B0\u1EDDi v\u1EBD\u201D c\u1EE7a b\u01B0\u1EDBc n\xE0y" })
  ];
  const rows = [...ctx.design.values()].flatMap((d) => {
    const p = ctx.byId.get(d.product_id);
    if (!p || p.stage === "p0" || p.stage === "p1") return [];
    const mine = d.assignee_id === user.id;
    const reviewer = isRndEditor(user) || canApprove(user, p.team_id);
    const edit = [
      ...canWorkOn(user, p) ? ["assignee_id", ...PRODUCT_EDIT] : [],
      ...mine || isRndEditor(user) ? ["images_3d", "file_url", "draw_status", "note"] : [],
      ...reviewer ? ["review", "review_note", "note"] : [],
      ...isRndEditor(user) ? ["received", "done_at"] : []
    ];
    return [{
      id: p.id,
      href: `/rnd/${p.id}`,
      muted: !!p.killed_at,
      edit,
      del: isRndEditor(user),
      cells: {
        phase: phaseOf(ctx, p),
        st_code: p.st_code,
        team: p.team_id,
        received: d.created_at,
        name: p.name,
        images: ctx.imgs(p.image_paths),
        ref_url: p.ref_url,
        images_3d: ctx.imgs(d.image_paths),
        file_url: d.file_url,
        assignee_id: d.assignee_id,
        draw_status: drawLabel(d.status),
        review: d.status === "review" ? "Ch\u1EDD duy\u1EC7t" : d.status === "done" ? "\u0110\u1EA1t" : d.status === "redo" ? "S\u1EEDa l\u1EA1i" : null,
        note: d.note,
        review_note: d.review_note,
        done_at: d.done_at,
        days: days(d.created_at, d.done_at),
        creator: p.created_by
      }
    }];
  });
  return { cols, rows };
}
async function ordersTable(ctx) {
  const { user, options: o2 } = ctx;
  const ids = ctx.orders.map((x) => String(x.id));
  const logs = ids.length ? await fetchAll((a, b) => sb.rnd().from("status_log").select("entity_id, value, at").eq("entity", "order").in("entity_id", ids).order("at").range(a, b)) : [];
  const steps = o2.order_status.filter((s) => s.flag !== "cancel" && s.flag !== "done" && s.flag !== "draft");
  const showCost = isRndEditor(user) || canSeeProfit(user);
  const cols = [
    stCol,
    phaseCol,
    lookup({ key: "code", label: "SPU", type: "text", width: 100 }),
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    // Chi phí SX đứng trước Trạng thái: trên thẻ thư viện, ô nhập chi phí nằm phía trên các nút trạng thái
    ...showCost ? [editable({ key: "cost", label: "Chi ph\xED SX / chi\u1EBFc", type: "money", sum: true, action: true, hint: "\u0110\u01A0N GI\xC1 m\u1ED7i chi\u1EBFc do x\u01B0\u1EDFng b\xE1o \u2014 h\u1EC7 th\u1ED1ng nh\xE2n v\u1EDBi S\u1ED1 l\u01B0\u1EE3ng \u0111\u1EC3 ra Th\xE0nh ti\u1EC1n. Nh\u1EADp t\u1ED5ng c\u1EA3 \u0111\u01A1n s\u1EBD l\xE0m b\xE1o c\xE1o chi ph\xED sai" })] : [],
    editable({ key: "status", label: "Tr\u1EA1ng th\xE1i \u0111\u01A1n", type: "select", options: o2.order_status, width: 140, action: true, nextOnly: true, hint: "Ti\u1EBFn \u0111\u1ED9 \u0111\u01A1n \u0111\u1EB7t m\u1EABu: \u0110\u1EB7t h\xE0ng \u2192 Ch\u1ED1t \u0111\xFAc \u2192 Ho\xE0n th\xE0nh. Ch\u1ECDn \u201CHo\xE0n th\xE0nh\u201D \u2192 t\u1EF1 t\u1EA1o y\xEAu c\u1EA7u quay v\xE0 m\u1EABu sang P3. Ch\u1EC9 ch\u1ECDn \u0111\u01B0\u1EE3c b\u01B0\u1EDBc k\u1EBF ti\u1EBFp" }),
    editable({ key: "ordered_at", label: "Ng\xE0y \u0111\u1EB7t h\xE0ng", type: "date", hint: "Ng\xE0y g\u1EEDi \u0111\u01A1n cho x\u01B0\u1EDFng \u2014 k\u1EF3 c\u1EE7a b\xE1o c\xE1o Chi ph\xED test t\xEDnh theo ng\xE0y n\xE0y" }),
    editable({ key: "expected_at", label: "Ng\xE0y d\u1EF1 ki\u1EBFn ho\xE0n th\xE0nh", type: "date", width: 130, hint: "Ng\xE0y x\u01B0\u1EDFng h\u1EB9n giao m\u1EABu" }),
    editable({ key: "received_at", label: "Ng\xE0y nh\u1EADn h\xE0ng", type: "date", hint: "Ng\xE0y nh\u1EADn m\u1EABu th\u1EADt t\u1EEB x\u01B0\u1EDFng" }),
    editable({ key: "qty", label: "S\u1ED1 l\u01B0\u1EE3ng", type: "number", width: 90, sum: true, hint: "S\u1ED1 chi\u1EBFc \u0111\u1EB7t trong \u0111\u01A1n \u2014 nh\xE2n v\u1EDBi Chi ph\xED SX / chi\u1EBFc \u0111\u1EC3 ra Th\xE0nh ti\u1EC1n (\u0111\u1EC3 tr\u1ED1ng t\xEDnh l\xE0 1)" }),
    editable({ key: "unit", label: "\u0110\u01A1n v\u1ECB t\xEDnh", type: "select", options: o2.unit, width: 110, hint: "Chi\u1EBFc / b\u1ED9 / \u0111\xF4i\u2026" }),
    ...showCost ? [
      editable({ key: "cost_other", label: "Chi ph\xED kh\xE1c", type: "money", sum: true, hint: "Kho\u1EA3n ph\xE1t sinh c\u1EE7a C\u1EA2 \u0110\u01A0N (v\u1EADn chuy\u1EC3n, khu\xF4n, \u0111\xE1\u2026) \u2014 kh\xF4ng nh\xE2n v\u1EDBi s\u1ED1 l\u01B0\u1EE3ng" }),
      { key: "cost_total", label: "Th\xE0nh ti\u1EC1n", type: "money", width: 120, sum: true, hint: "T\u1EF1 t\xEDnh: Chi ph\xED SX / chi\u1EBFc \xD7 S\u1ED1 l\u01B0\u1EE3ng + Chi ph\xED kh\xE1c (s\u1ED1 l\u01B0\u1EE3ng tr\u1ED1ng t\xEDnh l\xE0 1). \u0110\xE2y l\xE0 s\u1ED1 \u0111\u01B0a v\xE0o c\xE1c b\xE1o c\xE1o chi ph\xED." }
    ] : [],
    editable({ key: "price", label: "Gi\xE1 b\xE1n c\u1EE7a \u0111\u01A1n", type: "money", hint: "Gi\xE1 b\xE1n ghi tr\xEAn \u0111\u01A1n \u0111\u1EB7t m\u1EABu n\xE0y \u2014 kh\xE1c \u201CGi\xE1 b\xE1n d\u1EF1 ki\u1EBFn\u201D c\u1EE7a m\u1EABu \u1EDF c\xE1c b\u1EA3ng sau" }),
    editable({ key: "note", label: "Ghi ch\xFA \u0111\u01A1n", type: "text", width: 160 }),
    editable({ key: "supplier", label: "Nh\xE0 cung c\u1EA5p", type: "select", options: o2.supplier, width: 120, hint: "X\u01B0\u1EDFng / nh\xE0 cung c\u1EA5p nh\u1EADn \u0111\u01A1n" }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "file_3d", label: "File 3D", type: "link", hint: "Link file 3D c\u1EE7a m\u1EABu (l\u1EA5y t\u1EEB b\u1EA3ng S\u1EA3n xu\u1EA5t m\u1EABu) \u2014 g\u1EEDi k\xE8m cho x\u01B0\u1EDFng" }),
    editable({ key: "material", label: "Ch\u1EA5t li\u1EC7u", type: "select", options: o2.material, width: 120 }),
    editable({ key: "stone", label: "Lo\u1EA1i \u0111\xE1", type: "multi", options: o2.stone }),
    editable({ key: "color", label: "M\xE0u s\u1EAFc", type: "multi", options: o2.color, hint: "M\xE0u c\u1EE7a \u0111\u01A1n n\xE0y (v\xE0ng tr\u1EAFng, v\xE0ng h\u1ED3ng\u2026) \u2014 c\xF3 th\u1EC3 kh\xE1c gi\u1EEFa c\xE1c \u0111\u01A1n c\u1EE7a c\xF9ng m\u1EABu" }),
    editable({ key: "weight_chi", label: "Tr\u1ECDng l\u01B0\u1EE3ng (ch\u1EC9)", type: "number", width: 110, hint: "Tr\u1ECDng l\u01B0\u1EE3ng v\xE0ng / b\u1EA1c c\u1EE7a m\u1EABu, \u0111\u01A1n v\u1ECB ch\u1EC9" }),
    editable({ key: "size", label: "Size", type: "text", width: 90, hint: "C\u1EE1 m\u1EABu \u0111\u1EB7t (ni nh\u1EABn, \u0111\u1ED9 d\xE0i d\xE2y\u2026)" }),
    { key: "sx_days", label: "Th\u1EDDi gian SX", type: "number", suffix: " ng\xE0y", width: 110, hint: "T\u1EEB ng\xE0y \u0111\u1EB7t t\u1EDBi ng\xE0y nh\u1EADn (ch\u01B0a nh\u1EADn: t\u1EDBi h\xF4m nay)" },
    ...steps.map((s) => ({ key: `step:${s.value}`, label: `TG ${s.value}`, type: "number", suffix: " ng\xE0y", width: 120, hint: `S\u1ED1 ng\xE0y \u1EDF tr\u1EA1ng th\xE1i "${s.value}"` })),
    { key: "created_by", label: "Ng\u01B0\u1EDDi t\u1EA1o \u0111\u01A1n", type: "person", people: [{ id: "auto", name: "T\u1EF1 \u0111\u1ED9ng" }, ...ctx.people], hint: "Ng\u01B0\u1EDDi t\u1EA1o \u0111\u01A1n \u0111\u1EB7t m\u1EABu n\xE0y (\u201CT\u1EF1 \u0111\u1ED9ng\u201D = \u0111\u01A1n do h\u1EC7 th\u1ED1ng t\u1EA1o khi 3D \u0111\u01B0\u1EE3c duy\u1EC7t \u0110\u1EA1t)" },
    { key: "updated_at", label: "Th\u1EDDi gian c\u1EADp nh\u1EADt", type: "datetime", hint: "L\u1EA7n s\u1EEDa g\u1EA7n nh\u1EA5t c\u1EE7a \u0111\u01A1n n\xE0y" },
    { key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 120, hint: "Team c\u1EE7a m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" },
    { key: "collector", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" }
  ];
  const byOrder = /* @__PURE__ */ new Map();
  for (const l of logs) byOrder.set(l.entity_id, [...byOrder.get(l.entity_id) ?? [], l]);
  const rows = ctx.orders.flatMap((x) => {
    const p = ctx.byId.get(x.product_id);
    if (!p) return [];
    const hist = byOrder.get(String(x.id)) ?? [];
    const stepDays = {};
    for (const s of steps) {
      let ms = 0;
      hist.forEach((h, i) => {
        if (normOrderStatus(h.value) === s.value) ms += Date.parse(hist[i + 1]?.at ?? (/* @__PURE__ */ new Date()).toISOString()) - Date.parse(h.at);
      });
      stepDays[`step:${s.value}`] = hist.some((h) => normOrderStatus(h.value) === s.value) ? Math.round(ms / DAY3 * 10) / 10 : null;
    }
    const cancelled = flagged(o2.order_status, "cancel").includes(x.status);
    return [{
      id: String(x.id),
      pid: p.id,
      href: `/rnd/${p.id}`,
      muted: cancelled || !!p.killed_at,
      edit: isRndEditor(user) ? "all" : [],
      del: isRndEditor(user),
      cells: {
        phase: phaseOf(ctx, p),
        st_code: p.st_code,
        code: p.code,
        name: p.name,
        status: normOrderStatus(x.status),
        ordered_at: x.ordered_at,
        expected_at: x.expected_at,
        received_at: x.received_at,
        qty: x.qty,
        unit: x.unit,
        cost: x.cost,
        cost_other: x.cost_other,
        cost_total: orderCost(x),
        price: x.price,
        note: x.note,
        supplier: x.supplier,
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        file_3d: ctx.design.get(p.id)?.file_url ?? null,
        material: p.material,
        stone: p.stone,
        color: x.color,
        weight_chi: x.weight_chi,
        size: x.size,
        sx_days: cancelled ? null : days(x.ordered_at, x.received_at),
        ...stepDays,
        created_by: x.created_by ?? "auto",
        updated_at: x.updated_at,
        team_id: p.team_id,
        collector: p.created_by
      }
    }];
  });
  return { cols, rows };
}
function mediaTable(ctx) {
  const { user, options: o2 } = ctx;
  const medias = ctx.peopleOf(["media", "rnd", "admin"]);
  const cols = [
    stCol,
    phaseCol,
    editable({ key: "code", label: "SPU", type: "text", width: 100, hint: "G\u1EAFn m\xE3 SPU (hashtag) \u2014 d\xF9ng khi \u0111\u0103ng video" }),
    editable({ key: "received_at", label: "Ng\xE0y nh\u1EADn vi\u1EC7c quay", type: "datetime", hint: "Th\u1EDDi \u0111i\u1EC3m media nh\u1EADn y\xEAu c\u1EA7u quay (t\u1EF1 ghi khi \u0111\u01A1n \u0111\u1EB7t m\u1EABu Ho\xE0n th\xE0nh)" }),
    editable({ key: "deadline", label: "Deadline", type: "date" }),
    editable({ key: "photos", label: "\u1EA2nh ch\u1EE5p SP", type: "images", imageKind: "media" }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    editable({ key: "images_3d", label: "\u1EA2nh 3D", type: "images", imageKind: "design" }),
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    // Yêu cầu nội dung / Duyệt source đã bỏ: mọi yêu cầu mặc định là "Quay sản phẩm"; báo "Hoàn thành" (có link drive) là source xong → mẫu sang P4
    editable({ key: "note", label: "Ghi ch\xFA", type: "longtext", width: 180 }),
    editable({ key: "status", label: "Tr\u1EA1ng th\xE1i x\u1EED l\xFD", type: "select", options: MEDIA_STATUS_OPTS, width: 140, action: true, dropdown: true }),
    editable({ key: "drive_url", label: "Link drive file media", type: "link", width: 220 }),
    editable({ key: "assignee_id", label: "Ng\u01B0\u1EDDi ph\u1EE5 tr\xE1ch", type: "person", people: ctx.rndTeamPeople, action: true }),
    // chỉ thành viên team PT Sản Phẩm
    editable({ key: "done_at", label: "Ng\xE0y ho\xE0n th\xE0nh Source", type: "date", width: 130 }),
    editable({ key: "lead_id", label: "Tr\u01B0\u1EDFng nh\xF3m media", type: "person", people: medias }),
    { key: "created_by", label: "Ng\u01B0\u1EDDi t\u1EA1o y\xEAu c\u1EA7u", type: "person", people: [{ id: "auto", name: "T\u1EF1 \u0111\u1ED9ng" }, ...ctx.people], hint: "Ng\u01B0\u1EDDi t\u1EA1o y\xEAu c\u1EA7u quay (\u201CT\u1EF1 \u0111\u1ED9ng\u201D = h\u1EC7 th\u1ED1ng t\u1EA1o khi \u0111\u01A1n \u0111\u1EB7t m\u1EABu Ho\xE0n th\xE0nh)" },
    { key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 120, hint: "Team c\u1EE7a m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" },
    { key: "collector", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" }
  ];
  const rows = ctx.media.flatMap((m) => {
    const p = ctx.byId.get(m.product_id);
    if (!p) return [];
    const editor = isRndEditor(user), lead = m.lead_id === user.id, mine = m.assignee_id === user.id;
    const reviewer = editor || canApprove(user, p.team_id) || lead;
    const edit = [
      ...editor || lead ? ["code", "deadline", "assignee_id", "received_at", "done_at"] : [],
      ...editor ? ["lead_id"] : [],
      ...editor || lead || mine ? ["note", "drive_url", "status", "photos"] : [],
      ...canWorkOn(user, p) ? ["images", "images_3d", ...PRODUCT_EDIT] : []
    ];
    return [{
      id: String(m.id),
      pid: p.id,
      href: `/rnd/${p.id}`,
      muted: !!p.killed_at,
      edit,
      del: editor || lead,
      cells: {
        phase: phaseOf(ctx, p),
        st_code: p.st_code,
        code: p.code,
        received_at: m.received_at,
        deadline: m.deadline,
        photos: ctx.imgs(m.photo_paths),
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        name: p.name,
        note: m.note,
        status: m.status === "todo" ? "Ch\u1EDD x\u1EED l\xFD" : m.status === "doing" ? "\u0110ang quay" : "Ho\xE0n th\xE0nh",
        drive_url: m.drive_url ?? p.source_url ?? null,
        // chưa nhập link drive riêng thì hiện kho Source của mẫu (ô "Link source" ở trang chi tiết)
        assignee_id: m.assignee_id,
        done_at: m.done_at,
        lead_id: m.lead_id,
        created_by: m.created_by ?? "auto",
        team_id: p.team_id,
        collector: p.created_by
      }
    }];
  });
  return { cols, rows };
}
async function marketStats(codes) {
  const out = /* @__PURE__ */ new Map();
  if (!codes.length) return out;
  const dbStats = await rndCodeStats(codes.map((c) => ({ id: c.id, codes: [c.code], from: c.from ?? null, to: c.to ?? null })));
  if (dbStats) {
    for (const c of codes) {
      const r = dbStats.get(c.id);
      out.set(c.id, {
        first: r?.first ?? null,
        videos: r?.videos ?? 0,
        views: r?.views ?? 0,
        engagement: r ? r.reactions + r.comments + r.shares : 0,
        topUrl: r?.topUrl ?? null,
        sold: 0,
        returned: 0,
        viewers: r?.viewers ?? 0,
        clicks: r?.clicks ?? 0,
        trendPct: null
      });
    }
  } else {
    const posts = await fetchAll((a, b) => sb.social().from("posts").select("channel_id, product_codes, published_at, kind, views, viewers, clicks, reactions, comments, shares, permalink_url").overlaps("product_codes", codes.map((c) => c.code)).order("published_at").range(a, b));
    for (const c of codes) {
      const mine = posts.filter((p) => {
        const d = vnDate2(p.published_at);
        return p.product_codes.includes(c.code) && (!c.from || d >= c.from) && (!c.to || d <= c.to);
      });
      const top = [...mine].sort((a, b) => Number(b.views) - Number(a.views))[0];
      out.set(c.id, {
        first: mine[0] ? vnDate2(mine[0].published_at) : null,
        videos: mine.filter((p) => p.kind === "video" || p.kind === "reel").length,
        views: mine.reduce((t, p) => t + Number(p.views), 0),
        engagement: mine.reduce((t, p) => t + Number(p.reactions) + Number(p.comments ?? 0) + Number(p.shares ?? 0), 0),
        topUrl: top?.permalink_url ?? null,
        sold: 0,
        returned: 0,
        viewers: mine.reduce((t, p) => t + Number(p.viewers), 0),
        clicks: mine.reduce((t, p) => t + Number(p.clicks), 0),
        trendPct: null
      });
    }
  }
  const salesCodes = [...new Set(codes.map((c) => (c.sapo ?? c.code).toUpperCase()))];
  const today = vnDate2((/* @__PURE__ */ new Date()).toISOString());
  const dayAgo = (n) => new Date(Date.parse(today) - n * DAY3).toISOString().slice(0, 10);
  const firsts = [...out.values()].map((s) => s.first).filter(Boolean).sort();
  const earliest = firsts[0] ? firsts[0] < dayAgo(13) ? firsts[0] : dayAgo(13) : null;
  if (earliest) {
    const sales = await loadDailySales({ codes: salesCodes, from: earliest });
    for (const c of codes) {
      const s = out.get(c.id);
      const from = c.from ?? s.first;
      if (!from) continue;
      let last7 = 0, prev7 = 0;
      for (const r of sales) {
        if (r.code !== (c.sapo ?? c.code).toUpperCase()) continue;
        const net = Number(r.qty_sold) - Number(r.qty_returned);
        if (r.date >= dayAgo(6)) last7 += net;
        else if (r.date >= dayAgo(13)) prev7 += net;
      }
      s.trendPct = prev7 > 0 ? (last7 - prev7) / prev7 * 100 : null;
      for (const r of sales) {
        if (r.code !== (c.sapo ?? c.code).toUpperCase() || r.date < from || c.to && r.date > c.to) continue;
        s.sold += Number(r.qty_sold);
        s.returned += Number(r.qty_returned);
      }
    }
  }
  return out;
}
async function tailRows(ctx, stages) {
  const list = ctx.products.filter((p) => stages.includes(p.stage));
  const [{ data: decs }, { data: evs }] = await Promise.all([
    list.length ? sb.rnd().from("current_decisions").select("product_id, result, suggested, decided_at, decided_by").in("product_id", list.map((p) => p.id)) : { data: [] },
    list.some((p) => p.code) ? sb.rnd().from("evaluations").select("code, result, first_post_date, window_end, days_elapsed, sales_status, traffic_status, checks, forecast, evaluated_at, metrics").in("code", list.map((p) => p.code).filter(Boolean)) : { data: [] }
  ]);
  const win = new Map((evs ?? []).map((e) => {
    const w = e.metrics?.window;
    return [e.code, w?.from && w?.to ? { from: w.from, to: w.to } : { from: e.first_post_date, to: e.window_end }];
  }));
  return {
    list,
    dec: new Map((decs ?? []).map((d) => [d.product_id, d])),
    ev: new Map((evs ?? []).map((e) => [e.code, e.result])),
    // Bản đánh giá đầy đủ của hệ thống (cập nhật mỗi lần đồng bộ)
    evFull: new Map((evs ?? []).map((e) => [e.code, e])),
    // Đề xuất hệ thống đã đổi SAU khi duyệt kết luận (VD đã FAIL nhưng video trong cửa sổ test viral muộn)
    drift: (p) => {
      const d = decs?.find((x) => x.product_id === p.id), e = p.code ? evs?.find((x) => x.code === p.code) : void 0;
      return d && e && e.result !== "testing" && e.result !== d.result && e.result !== d.suggested ? `\u26A0 \u0110\xE3 duy\u1EC7t ${RESULT_TO[d.result]}, \u0111\u1EC1 xu\u1EA5t m\u1EDBi ${RESULT_TO[e.result]}` : null;
    },
    // Cửa sổ test giống bộ máy đánh giá → số trên bảng khớp với đề xuất; chưa có đánh giá → từ ngày sưu tầm
    window: (p) => ({
      id: p.id,
      code: p.code,
      sapo: p.sapo_code,
      ...win.get(p.code) ?? { from: trafficFrom(p), to: null }
    })
  };
}
async function trafficTable(ctx) {
  const { user, options: o2 } = ctx;
  const { list: all, dec, evFull, window, drift } = await tailRows(ctx, ["p2", "p3", "p4", "p5", "p6"]);
  const stats = await marketStats(all.filter((p) => p.code).map(window));
  const list = all.filter((p) => p.code && (stats.get(p.id)?.first || evFull.has(p.code)));
  const mediaDone = (pid) => ctx.media.filter((m) => m.product_id === pid && m.done_at).map((m) => m.done_at).sort().at(-1) ?? null;
  const life = await rndCodeStats(list.map((p) => ({ id: p.id, codes: [p.code] })));
  const cols = [
    stCol,
    lookup({ key: "code", label: "SPU", type: "text", width: 100 }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    { key: "suggested", label: "\u0110\u1EC1 xu\u1EA5t h\u1EC7 th\u1ED1ng", type: "badge", options: RESULT_OPTS, width: 130, hint: "H\u1EC7 th\u1ED1ng t\u1EF1 ch\u1EA5m theo KPI m\u1ED7i l\u1EA7n \u0111\u1ED3ng b\u1ED9" },
    phaseCol,
    { key: "test_day", label: "Ti\u1EBFn \u0111\u1ED9 test", type: "text", width: 120, hint: "Ng\xE0y th\u1EE9 m\u1EA5y / s\u1ED1 ng\xE0y c\u1EEDa s\u1ED5 test (t\xEDnh t\u1EEB video \u0111\u1EA7u ti\xEAn)" },
    { key: "all_views", label: "T\u1ED5ng views", type: "number", sum: true, hint: "TR\u1ECCN \u0110\u1EDCI: t\u1ED5ng l\u01B0\u1EE3t xem m\u1ECDi video g\u1EAFn m\xE3, m\u1ECDi Page / k\xEAnh, t\u1EEB video \u0111\u1EA7u ti\xEAn \u0111\u1EBFn nay (kh\xF4ng gi\u1EDBi h\u1EA1n c\u1EEDa s\u1ED5 test)" },
    { key: "all_videos", label: "T\u1ED5ng video", type: "number", width: 90, sum: true, hint: "TR\u1ECCN \u0110\u1EDCI: s\u1ED1 video g\u1EAFn m\xE3 \u0111\xE3 \u0111\u0103ng, m\u1ECDi Page / k\xEAnh" },
    { key: "views", label: "Views test", type: "number", sum: true, hint: "Ch\u1EC9 trong c\u1EEDa s\u1ED5 test (7 ng\xE0y \u0111\u1EA7u ho\u1EB7c 7 ng\xE0y g\u1EA7n nh\u1EA5t) \u2014 s\u1ED1 d\xF9ng \u0111\u1EC3 ch\u1EA5m KPI; t\u1ED5ng c\u1EA3 v\xF2ng \u0111\u1EDDi xem c\u1ED9t T\u1ED5ng views" },
    { key: "viewers", label: "Ng\u01B0\u1EDDi xem", type: "number", sum: true, hint: "T\u1ED5ng ng\u01B0\u1EDDi xem c\xE1c video trong c\u1EEDa s\u1ED5 (ch\u1EC9 Facebook c\xF3 s\u1ED1 n\xE0y). KPI Traffic \u0111\u1EA1t khi l\u01B0\u1EE3t xem ho\u1EB7c ng\u01B0\u1EDDi xem \u0111\u1EE7 ng\u01B0\u1EE1ng \u1EDF C\xE0i \u0111\u1EB7t" },
    { key: "sold", label: "SL b\xE1n test", type: "number", sum: true, hint: "T\u1EF1 \u0111\u1ED9ng: SL b\xE1n trong c\u1EEDa s\u1ED5 test \u2014 c\xF9ng s\u1ED1 h\u1EC7 th\u1ED1ng d\xF9ng \u0111\u1EC3 \u0111\u1EC1 xu\u1EA5t (Qlydonhang)" },
    { key: "videos", label: "Video test", type: "number", width: 90, sum: true, hint: "Ch\u1EC9 video \u0111\u0103ng trong c\u1EEDa s\u1ED5 test; t\u1ED5ng c\u1EA3 v\xF2ng \u0111\u1EDDi xem c\u1ED9t T\u1ED5ng video" },
    { key: "kpi_status", label: "\u0110\xE1nh gi\xE1 KPI", type: "text", width: 200, hint: "Tr\u1EA1ng th\xE1i nh\xF3m KPI b\xE1n h\xE0ng / traffic" },
    { key: "forecast", label: "D\u1EF1 b\xE1o cu\u1ED1i k\u1EF3", type: "badge", options: RESULT_OPTS, width: 120, hint: "\u01AF\u1EDBc t\xEDnh k\u1EBFt qu\u1EA3 khi h\u1EBFt c\u1EEDa s\u1ED5 test n\u1EBFu gi\u1EEF t\u1ED1c \u0111\u1ED9 hi\u1EC7n t\u1EA1i" },
    { key: "first_post", label: "Ng\xE0y \u0111\u0103ng video", type: "date", hint: "T\u1EF1 \u0111\u1ED9ng: b\xE0i \u0111\u1EA7u ti\xEAn g\u1EAFn hashtag m\xE3 (t\u1EEB ng\xE0y s\u01B0u t\u1EA7m)" },
    { key: "kpi_detail", label: "Chi ti\u1EBFt KPI", type: "longtext", width: 240, hint: "T\u1EEBng ch\u1EC9 ti\xEAu: th\u1EF1c t\u1EBF / m\u1EE5c ti\xEAu (\u2713 = \u0111\u1EA1t)" },
    { key: "engagement", label: "T\u01B0\u01A1ng t\xE1c", type: "number", sum: true },
    { key: "returned", label: "SL ho\xE0n/hu\u1EF7", type: "number", sum: true, hint: "SL ho\xE0n / hu\u1EF7 trong c\u1EEDa s\u1ED5 test" },
    { key: "video_url", label: "Link video", type: "link", hint: "T\u1EF1 \u0111\u1ED9ng: video nhi\u1EC1u view nh\u1EA5t" },
    { key: "evaluated_at", label: "H\u1EC7 th\u1ED1ng c\u1EADp nh\u1EADt", type: "datetime", hint: "L\u1EA7n ch\u1EA5m g\u1EA7n nh\u1EA5t (sau m\u1ED7i l\u1EA7n \u0111\u1ED3ng b\u1ED9)" },
    { key: "received", label: "Ng\xE0y xong source", type: "date", hint: "Ng\xE0y media b\xE1o Ho\xE0n th\xE0nh source (y\xEAu c\u1EA7u quay g\u1EA7n nh\u1EA5t c\u1EE7a m\u1EABu)" },
    editable({ key: "expected_cost", label: "Gi\xE1 v\u1ED1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "expected_price", label: "Gi\xE1 b\xE1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "group", label: "Nh\xF3m SP", type: "select", options: GROUP_OPTS, width: 100, hint: "C\xF9ng d\u1EEF li\u1EC7u v\u1EDBi c\u1ED9t Nh\xF3m SP \u1EDF b\u1EA3ng S\u01B0u t\u1EA7m" }),
    editable({ key: "traffic_owner", label: "Ng\u01B0\u1EDDi ph\u1EE5 tr\xE1ch traffic", type: "person", people: ctx.peopleOf(["rnd", "admin", "media"]), hint: "Ng\u01B0\u1EDDi theo d\xF5i hi\u1EC7u qu\u1EA3 traffic c\u1EE7a m\u1EABu \u2014 kh\xE1c \u201CNg\u01B0\u1EDDi ph\u1EE5 tr\xE1ch\u201D quay source \u1EDF b\u1EA3ng Ho\xE0n th\xE0nh m\u1EABu" }),
    editable({ key: "customer_feedback", label: "Kh\xE1ch h\xE0ng ph\u1EA3n h\u1ED3i", type: "longtext", width: 200 }),
    editable({ key: "ads_cost", label: "Chi ph\xED Ads", type: "money", sum: true }),
    { key: "drift", label: "C\u1EA3nh b\xE1o", type: "text", width: 220, hint: "\u0110\u1EC1 xu\u1EA5t h\u1EC7 th\u1ED1ng kh\xE1c k\u1EBFt lu\u1EADn \u0111\xE3 duy\u1EC7t \u2192 xem l\u1EA1i \u1EDF b\u1EA3ng Win" },
    editable({ key: "traffic_review", label: "\u0110\xE1nh gi\xE1 traffic", type: "select", options: o2.review, width: 130, action: true, hint: "Nh\u1EADn \u0111\u1ECBnh c\u1EE7a ng\u01B0\u1EDDi ph\u1EE5 tr\xE1ch v\u1EC1 hi\u1EC7u qu\u1EA3 traffic trong l\xFAc test \u2014 kh\xE1c \u201C\u0110\xE1nh gi\xE1 hi\u1EC7u qu\u1EA3\u201D \u1EDF b\u1EA3ng Th\u01B0\u01A1ng m\u1EA1i ho\xE1 (\u0111\xE1nh gi\xE1 sau 30 ng\xE0y m\u1EDF b\xE1n)" }),
    editable({ key: "traffic_note", label: "Ghi ch\xFA", type: "longtext", width: 180 }),
    { key: "decided_at", label: "Ng\xE0y duy\u1EC7t k\u1EBFt lu\u1EADn", type: "date", hint: "Ng\xE0y duy\u1EC7t k\u1EBFt lu\u1EADn Win / th\u01B0\u01A1ng m\u1EA1i ho\xE1" },
    { key: "decided_by", label: "Ng\u01B0\u1EDDi duy\u1EC7t", type: "person", people: ctx.people },
    { key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 120, hint: "Team c\u1EE7a m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" },
    { key: "collector", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" }
  ];
  const rows = list.map((p) => {
    const s = stats.get(p.id);
    const d = dec.get(p.id);
    const e = p.code ? evFull.get(p.code) : void 0;
    const span = e ? days(e.first_post_date, e.window_end) + 1 : null;
    const edit = isRndEditor(user) || p.traffic_owner === user.id ? "all" : [];
    return {
      id: p.id,
      href: `/rnd/${p.id}`,
      muted: !!p.killed_at,
      edit,
      cells: {
        phase: phaseOf(ctx, p),
        st_code: p.st_code,
        code: p.code,
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        name: p.name,
        suggested: e ? RESULT_TO[e.result] : null,
        test_day: e ? e.metrics?.window?.kind === "recent" ? `${days(e.metrics.window.from, e.metrics.window.to) + 1} ng\xE0y g\u1EA7n nh\u1EA5t` : e.days_elapsed >= span ? `Xong (${span} ng\xE0y)` : `Ng\xE0y ${e.days_elapsed + 1}/${span}` : "Ch\u1EDD h\u1EC7 th\u1ED1ng ch\u1EA5m",
        views: s?.views ?? 0,
        viewers: s?.viewers ?? 0,
        sold: s ? s.sold - s.returned : 0,
        videos: s?.videos ?? 0,
        all_views: life?.get(p.id)?.views ?? s?.views ?? 0,
        all_videos: life?.get(p.id)?.videos ?? s?.videos ?? 0,
        kpi_status: e ? `B\xE1n: ${STATUS_TEXT[e.sales_status] ?? e.sales_status} \xB7 Traffic: ${STATUS_TEXT[e.traffic_status] ?? e.traffic_status}` : null,
        forecast: e?.forecast && e.result === "testing" ? RESULT_TO[e.forecast.predicted] ?? null : null,
        first_post: e?.first_post_date ?? s?.first ?? null,
        kpi_detail: e ? kpiLines(e) || null : null,
        engagement: s?.engagement ?? 0,
        returned: s?.returned ?? 0,
        video_url: s?.topUrl ?? null,
        evaluated_at: e?.evaluated_at ?? null,
        received: mediaDone(p.id),
        expected_cost: p.expected_cost,
        expected_price: p.expected_price,
        group: p.product_group ? PRODUCT_GROUPS[p.product_group] : null,
        traffic_owner: p.traffic_owner ?? null,
        customer_feedback: p.customer_feedback ?? null,
        ads_cost: p.ads_cost ?? null,
        drift: drift(p),
        traffic_review: p.traffic_review ?? null,
        traffic_note: p.traffic_note ?? null,
        decided_at: d?.decided_at ?? null,
        decided_by: d?.decided_by ?? null,
        team_id: p.team_id,
        collector: p.created_by
      }
    };
  });
  return { cols, rows };
}
async function winTable(ctx) {
  const { user, options: o2 } = ctx;
  const showCost = isRndEditor(user) || canSeeProfit(user);
  const { list: staged, dec, ev, evFull, window, drift } = await tailRows(ctx, ["p4", "p5", "p6"]);
  const list = staged.filter((p) => p.stage !== "p4" || p.entry_source === "media" || !!p.code && ["win", "win_traffic", "win_sp"].includes(ev.get(p.code) ?? ""));
  const stats = await marketStats(list.filter((p) => p.code).map(window));
  const cols = [
    stCol,
    lookup({ key: "code", label: "SPU", type: "text", width: 100 }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    { key: "sold", label: "SL b\xE1n test", type: "number", sum: true, hint: "SL b\xE1n trong c\u1EEDa s\u1ED5 test, to\xE0n c\xF4ng ty: m\u1ECDi k\xEAnh b\xE1n (tr\u1EEB b\u1EA3o h\xE0nh)" },
    { key: "views", label: "Views test", type: "number", sum: true, hint: "L\u01B0\u1EE3t xem trong c\u1EEDa s\u1ED5 test, to\xE0n c\xF4ng ty: m\u1ECDi Page / k\xEAnh" },
    { key: "engagement", label: "T\u01B0\u01A1ng t\xE1c", type: "number", sum: true },
    // Số liệu để BOD duyệt thương mại hoá (chỉ đọc). Thứ tự = độ ưu tiên: thẻ thư viện chỉ lấy vài trường đầu nên thẻ gọn
    { key: "conversion", label: "Chuy\u1EC3n \u0111\u1ED5i", type: "number", suffix: "%", width: 100, hint: "SL b\xE1n thu\u1EA7n \xF7 ng\u01B0\u1EDDi xem trong c\u1EEDa s\u1ED5 test" },
    { key: "return_rate", label: "T\u1EC9 l\u1EC7 ho\xE0n", type: "number", suffix: "%", width: 90, hint: "SL ho\xE0n \xF7 SL b\xE1n trong c\u1EEDa s\u1ED5 test" },
    { key: "trend", label: "Xu h\u01B0\u1EDBng 7 ng\xE0y", type: "number", suffix: "%", width: 110, hint: "SL b\xE1n thu\u1EA7n 7 ng\xE0y g\u1EA7n nh\u1EA5t so v\u1EDBi 7 ng\xE0y tr\u01B0\u1EDBc \u0111\xF3 (d\u01B0\u01A1ng = \u0111ang t\u0103ng)" },
    { key: "margin", label: "Bi\xEAn LN d\u1EF1 ki\u1EBFn", type: "number", suffix: "%", width: 110, hint: "(Gi\xE1 b\xE1n \u2212 Gi\xE1 v\u1ED1n) \xF7 Gi\xE1 b\xE1n, theo gi\xE1 nh\u1EADp \u1EDF c\u1ED9t Gi\xE1 v\u1ED1n / Gi\xE1 b\xE1n" },
    ...showCost ? [{ key: "test_cost", label: "Chi ph\xED test", type: "money", width: 120, hint: "Chi ph\xED l\xE0m m\u1EABu (Chi ph\xED SX \xD7 s\u1ED1 l\u01B0\u1EE3ng + Chi ph\xED kh\xE1c c\u1EE7a c\xE1c \u0111\u01A1n \u0111\u1EB7t m\u1EABu) + Chi ph\xED Ads" }] : [],
    { key: "test_day", label: "Ti\u1EBFn \u0111\u1ED9 test", type: "text", width: 120, hint: "Ng\xE0y th\u1EE9 m\u1EA5y / s\u1ED1 ng\xE0y c\u1EEDa s\u1ED5 test (t\xEDnh t\u1EEB video \u0111\u1EA7u ti\xEAn)" },
    { key: "kpi_status", label: "\u0110\xE1nh gi\xE1 KPI", type: "text", width: 200, hint: "Tr\u1EA1ng th\xE1i nh\xF3m KPI b\xE1n h\xE0ng / traffic" },
    { key: "line", label: "D\xF2ng SP", type: "multi", options: o2.line, width: 110 },
    { key: "material", label: "Ch\u1EA5t li\u1EC7u", type: "select", options: o2.material, width: 110 },
    { key: "stone", label: "Lo\u1EA1i \u0111\xE1", type: "multi", options: o2.stone, width: 130 },
    { key: "group", label: "Nh\xF3m SP", type: "select", options: GROUP_OPTS, width: 100 },
    { key: "team", label: "Team", type: "text", width: 130, hint: "Team ph\u1EE5 tr\xE1ch m\u1EABu" },
    { key: "videos", label: "Video test", type: "number", width: 90, sum: true, hint: "S\u1ED1 video / reel \u0111\u0103ng trong c\u1EEDa s\u1ED5 test" },
    { key: "viewers", label: "Ng\u01B0\u1EDDi xem", type: "number", sum: true },
    { key: "ctr", label: "CTR", type: "number", suffix: "%", width: 80, hint: "L\u01B0\u1EE3t nh\u1EA5p \xF7 l\u01B0\u1EE3t xem" },
    ...showCost ? [{ key: "sample_cost", label: "Chi ph\xED l\xE0m m\u1EABu", type: "money", width: 120, hint: "T\u1ED5ng Chi ph\xED SX \xD7 s\u1ED1 l\u01B0\u1EE3ng + Chi ph\xED kh\xE1c c\u1EE7a c\xE1c \u0111\u01A1n \u0111\u1EB7t m\u1EABu" }] : [],
    { key: "source_url", label: "Link source", type: "link", width: 140, hint: "Kho Source c\u1EE7a m\u1EABu (ch\u01B0a c\xF3 \u2192 link drive media \u0111\xE3 nh\u1EADp)" },
    { key: "ref_url", label: "Link m\u1EABu tham kh\u1EA3o", type: "link", width: 140 },
    editable({ key: "customer_feedback", label: "Kh\xE1ch h\xE0ng ph\u1EA3n h\u1ED3i", type: "longtext", width: 200 }),
    editable({ key: "expected_cost", label: "Gi\xE1 v\u1ED1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "expected_price", label: "Gi\xE1 b\xE1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "ads_cost", label: "Chi ph\xED Ads", type: "money", sum: true }),
    { key: "first_post", label: "Ng\xE0y \u0111\u0103ng video", type: "date", hint: "B\xE0i \u0111\u1EA7u ti\xEAn g\u1EAFn hashtag m\xE3 \u2014 m\u1ED1c \u0111\u1EC3 l\u1ECDc theo th\xE1ng" },
    { key: "suggested", label: "\u0110\u1EC1 xu\u1EA5t h\u1EC7 th\u1ED1ng", type: "badge", options: RESULT_OPTS, width: 130 },
    { key: "drift", label: "C\u1EA3nh b\xE1o", type: "text", width: 220, hint: "\u0110\u1EC1 xu\u1EA5t \u0111\u1ED5i sau khi duy\u1EC7t. M\u1EABu \u0111\xE3 FAIL v\u1EABn duy\u1EC7t l\u1EA1i \u0111\u01B0\u1EE3c \u2192 ch\u1ECDn WIN / WIN TRAFFIC \u0111\u1EC3 m\u1EDF l\u1EA1i" },
    editable({ key: "traffic_note", label: "Ghi ch\xFA duy\u1EC7t", type: "longtext", width: 200, hint: "B\u1EAFt bu\u1ED9c khi ch\u1ECDn kh\xE1c \u0111\u1EC1 xu\u1EA5t" }),
    editable({
      key: "decision",
      label: "Duy\u1EC7t th\u01B0\u01A1ng m\u1EA1i ho\xE1",
      type: "select",
      options: COMMERCIAL_OPTS,
      width: 170,
      action: true,
      noteKey: "traffic_note",
      hint: "Win do h\u1EC7 th\u1ED1ng t\u1EF1 ch\u1EA5m. Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team duy\u1EC7t tay: th\u01B0\u01A1ng m\u1EA1i ho\xE1 \u2192 P6, kh\xF4ng \u2192 d\u1EEBng m\u1EABu"
    }),
    editable({ key: "win_qty", label: "SL duy\u1EC7t s\u1EA3n xu\u1EA5t", type: "number", width: 120 }),
    { key: "decided_by", label: "Ng\u01B0\u1EDDi duy\u1EC7t", type: "person", people: ctx.people },
    { key: "decided_at", label: "Ng\xE0y duy\u1EC7t k\u1EBFt lu\u1EADn", type: "date", hint: "Ng\xE0y duy\u1EC7t k\u1EBFt lu\u1EADn Win / th\u01B0\u01A1ng m\u1EA1i ho\xE1" },
    { key: "collector", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" }
  ];
  const sampleCost = (pid) => ctx.orders.filter((x) => x.product_id === pid).reduce((t, x) => t + orderCost(x), 0);
  const rows = list.map((p) => {
    const s = stats.get(p.id);
    const d = dec.get(p.id);
    const approver = canApprove(user, p.team_id);
    const warn = drift(p);
    return {
      id: p.id,
      href: `/rnd/${p.id}`,
      muted: !!p.killed_at && !warn,
      edit: [
        ...approver && (!p.killed_at || warn) ? ["decision", "win_qty"] : [],
        ...approver || isRndEditor(user) ? ["traffic_note"] : [],
        ...canWorkOn(user, p) ? PRODUCT_EDIT : [],
        ...isRndEditor(user) || p.traffic_owner === user.id ? ["customer_feedback", "expected_cost", "expected_price", "ads_cost"] : []
      ],
      cells: {
        st_code: p.st_code,
        code: p.code,
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        name: p.name,
        sold: s?.sold ?? 0,
        views: s?.views ?? 0,
        line: p.line,
        material: p.material,
        stone: p.stone,
        group: p.product_group ? PRODUCT_GROUPS[p.product_group] : null,
        team: ctx.teams.find((t) => t.id === p.team_id)?.name ?? null,
        collector: p.created_by,
        margin: p.expected_cost && p.expected_price ? Math.round((p.expected_price - p.expected_cost) / p.expected_price * 1e3) / 10 : null,
        conversion: s && s.viewers > 0 ? Math.round((s.sold - s.returned) / s.viewers * 1e4) / 100 : null,
        return_rate: s && s.sold > 0 ? Math.round(s.returned / s.sold * 1e3) / 10 : null,
        trend: s?.trendPct == null ? null : Math.round(s.trendPct),
        viewers: s?.viewers ?? 0,
        ctr: s && s.views > 0 ? Math.round(s.clicks / s.views * 1e4) / 100 : null,
        test_cost: showCost ? sampleCost(p.id) + (p.ads_cost ?? 0) || null : null,
        sample_cost: showCost ? sampleCost(p.id) || null : null,
        source_url: p.source_url ?? ctx.media.find((m) => m.product_id === p.id && m.drive_url)?.drive_url ?? null,
        ref_url: p.ref_url ?? null,
        test_day: p.code && evFull.get(p.code) ? (() => {
          const e = evFull.get(p.code), span = days(e.first_post_date, e.window_end) + 1;
          return e.days_elapsed >= span ? `Xong (${span} ng\xE0y)` : `Ng\xE0y ${e.days_elapsed + 1}/${span}`;
        })() : "Ch\u1EDD h\u1EC7 th\u1ED1ng ch\u1EA5m",
        videos: s?.videos ?? 0,
        kpi_status: p.code && evFull.get(p.code) ? (() => {
          const e = evFull.get(p.code);
          return `B\xE1n: ${STATUS_TEXT[e.sales_status] ?? e.sales_status} \xB7 Traffic: ${STATUS_TEXT[e.traffic_status] ?? e.traffic_status}`;
        })() : null,
        engagement: s?.engagement ?? 0,
        customer_feedback: p.customer_feedback ?? null,
        expected_cost: p.expected_cost,
        expected_price: p.expected_price,
        ads_cost: p.ads_cost ?? null,
        first_post: (p.code ? evFull.get(p.code)?.first_post_date : null) ?? s?.first ?? null,
        suggested: p.code && ev.get(p.code) ? RESULT_TO[ev.get(p.code)] : null,
        drift: warn,
        traffic_note: p.traffic_note ?? null,
        decision: d ? d.result === "fail" ? COMMERCIAL_NO : p.stage === "p6" ? COMMERCIAL_YES : null : null
        // đã duyệt cũ nhưng mẫu chưa ở P6 → để trống, bấm lại "Thương mại hoá" sẽ đưa sang P6 win_qty: p.win_qty, decided_by: d?.decided_by ?? null, decided_at: d?.decided_at ?? null,
      }
    };
  });
  return { cols, rows };
}
async function effectTable(ctx) {
  const { user, options: o2 } = ctx;
  const { list } = await tailRows(ctx, ["p6"]);
  const addDays6 = (d, n) => new Date(Date.parse(d) + n * DAY3).toISOString().slice(0, 10);
  const stats = await marketStats(list.filter((p) => p.code).map((p) => {
    const from = p.launch_date ?? (p.stage_at ? vnDate2(p.stage_at) : null);
    return { id: p.id, code: p.code, sapo: p.sapo_code, from: from ?? trafficFrom(p), to: from ? addDays6(from, 29) : null };
  }));
  const videoStats = await marketStats(list.filter((p) => p.code).map((p) => ({ id: p.id, code: p.code, sapo: p.sapo_code, from: trafficFrom(p), to: null })));
  const cols = [
    stCol,
    phaseCol,
    editable({ key: "launch_date", label: "Ng\xE0y m\u1EDF b\xE1n", type: "date" }),
    { key: "review_date", label: "Ng\xE0y \u0111\xE1nh gi\xE1", type: "date", hint: "Ng\xE0y m\u1EDF b\xE1n + 30" },
    lookup({ key: "code", label: "SPU", type: "text", width: 100 }),
    editable({ key: "images", label: "\u1EA2nh SP", type: "images", imageKind: "product" }),
    lookup({ key: "images_3d", label: "\u1EA2nh 3D", type: "images" }),
    // chỉ xem (ảnh do người vẽ 3D tải ở bảng Vẽ 3D): thẻ thư viện có nút chuyển Ảnh SP ↔ Ảnh 3D
    editable({ key: "name", label: "T\xEAn SP", type: "text", width: 220 }),
    { key: "sold_all", label: "SL b\xE1n (t\u1EEB khi \u0111\u0103ng)", type: "number", sum: true, hint: "T\u1ED5ng SL b\xE1n t\u1EEB ng\xE0y s\u01B0u t\u1EA7m / video \u0111\u1EA7u \u0111\u1EBFn nay (tr\u1EEB b\u1EA3o h\xE0nh) \u2014 t\u1EF1 c\u1EADp nh\u1EADt theo s\u1ED1 b\xE1n \u0111\u1ED3ng b\u1ED9" },
    { key: "sold", label: "SL b\xE1n 30 ng\xE0y", type: "number", sum: true, hint: "30 ng\xE0y t\u1EEB Ng\xE0y m\u1EDF b\xE1n" },
    { key: "returned", label: "SL ho\xE0n/hu\u1EF7", type: "number", sum: true },
    { key: "videos", label: "S\u1ED1 video (t\u1EEB khi \u0111\u0103ng)", type: "number", sum: true, hint: "S\u1ED1 video \u0111\xE3 l\xEAn (g\u1EAFn m\xE3 SPU), t\u1EEB khi \u0111\u0103ng \u0111\u1EBFn nay \u2014 t\u1EF1 c\u1EADp nh\u1EADt" },
    { key: "views", label: "Views (t\u1EEB khi \u0111\u0103ng)", type: "number", sum: true, hint: "T\u1ED5ng l\u01B0\u1EE3t xem c\xE1c video \u0111\xE3 l\xEAn, t\u1EEB khi \u0111\u0103ng \u0111\u1EBFn nay \u2014 t\u1EF1 c\u1EADp nh\u1EADt" },
    { key: "engagement", label: "T\u01B0\u01A1ng t\xE1c", type: "number", sum: true, hint: "T\u1ED5ng c\u1EA3m x\xFAc + b\xECnh lu\u1EADn + chia s\u1EBB c\u1EE7a c\xE1c video \u0111\xE3 l\xEAn \u2014 t\u1EF1 c\u1EADp nh\u1EADt" },
    editable({ key: "customer_feedback", label: "Kh\xE1ch h\xE0ng ph\u1EA3n h\u1ED3i", type: "longtext", width: 200 }),
    editable({ key: "expected_cost", label: "Gi\xE1 v\u1ED1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "expected_price", label: "Gi\xE1 b\xE1n d\u1EF1 ki\u1EBFn", type: "money" }),
    editable({ key: "ads_cost", label: "Chi ph\xED Ads", type: "money", sum: true }),
    editable({ key: "lifecycle_review", label: "\u0110\xE1nh gi\xE1 hi\u1EC7u qu\u1EA3", type: "select", options: o2.review, width: 130, action: true }),
    editable({ key: "lifecycle_note", label: "Ghi ch\xFA \u0111\xE1nh gi\xE1", type: "longtext", width: 200, hint: "Ghi ch\xFA khi \u0111\xE1nh gi\xE1 hi\u1EC7u qu\u1EA3 v\xF2ng \u0111\u1EDDi c\u1EE7a m\u1EABu" }),
    lookup({ key: "win_qty", label: "SL duy\u1EC7t s\u1EA3n xu\u1EA5t", type: "number", width: 120 }),
    { key: "team_id", label: "Team", type: "person", people: ctx.teamPeople, width: 120, hint: "Team c\u1EE7a m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" },
    { key: "collector", label: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m", type: "person", people: ctx.people, hint: "Ng\u01B0\u1EDDi s\u01B0u t\u1EA7m m\u1EABu \u2014 d\xF9ng \u0111\u1EC3 l\u1ECDc" }
  ];
  const rows = list.map((p) => {
    const s = stats.get(p.id), v = videoStats.get(p.id);
    const from = p.launch_date ?? (p.stage_at ? vnDate2(p.stage_at) : null);
    return {
      id: p.id,
      href: `/rnd/${p.id}`,
      edit: isRndEditor(user) || canApprove(user, p.team_id) ? "all" : [],
      cells: {
        phase: phaseOf(ctx, p),
        st_code: p.st_code,
        launch_date: p.launch_date ?? null,
        review_date: from ? addDays6(from, 30) : null,
        code: p.code,
        images: ctx.imgs(p.image_paths),
        images_3d: ctx.imgs(ctx.design.get(p.id)?.image_paths ?? []),
        name: p.name,
        sold: s?.sold ?? 0,
        returned: s?.returned ?? 0,
        sold_all: v?.sold ?? 0,
        videos: v?.videos ?? 0,
        views: v?.views ?? 0,
        engagement: v?.engagement ?? 0,
        customer_feedback: p.customer_feedback ?? null,
        expected_cost: p.expected_cost,
        expected_price: p.expected_price,
        ads_cost: p.ads_cost ?? null,
        lifecycle_review: p.lifecycle_review ?? null,
        lifecycle_note: p.lifecycle_note ?? null,
        win_qty: p.win_qty,
        team_id: p.team_id,
        collector: p.created_by
      }
    };
  });
  return { cols, rows };
}

// src/lib/rnd-workspace-types.ts
var WS_KEYS = ["collection", "approved", "design", "orders", "media", "traffic", "win", "effect"];
var MEDIA_WS_KEYS = ["collection", "media", "traffic", "win", "effect"];
var wsKeysFor = (role) => role === "media" ? MEDIA_WS_KEYS : WS_KEYS;

// src/lib/rnd-workspace.ts
var MONEY_COLS = /* @__PURE__ */ new Set(["price_ref", "expected_cost", "expected_price", "cost", "cost_other", "cost_total", "price", "ads_cost", "margin", "test_cost", "sample_cost", "capital"]);
function hideMoney(t, keepAdd = false) {
  return {
    ...t,
    cols: t.cols.filter((c) => !MONEY_COLS.has(c.key) && c.type !== "money"),
    rows: t.rows.map((r) => ({
      ...r,
      cells: Object.fromEntries(Object.entries(r.cells).filter(([k]) => !MONEY_COLS.has(k))),
      edit: void 0,
      del: false
    })),
    add: keepAdd ? t.add : null
    // bảng Sưu tầm: Media vẫn thêm được mẫu (form rút gọn), nhưng không sửa / xoá bản ghi
  };
}
async function buildWorkspace(user, keys = WS_KEYS) {
  const ctx = await loadContext(user);
  const pick = { key: "st_code", label: "M\xE3 ST", type: "person", people: ctx.productPick };
  const rndTeamId = ctx.teams.find((t) => t.name === RND_TEAM_NAME)?.id ?? null;
  const build = {
    collection: async () => ({
      ...collectionTable(ctx),
      // Ai cũng thêm được mẫu sưu tầm. R&D / Quản lý: form đầy đủ. Vai trò khác (Media…): form rút gọn — ảnh, link, tên, nguồn, chỉ số, dòng SP, nhóm SP
      // (không giá, không chất liệu / loại đá); Media mặc định "Đã có source". Team và Ngày ST tự động (theo tài khoản / ngày tạo).
      add: isRndEditor(user) ? {
        defaults: { approval: "B\u1EA3n nh\xE1p", team_id: rndTeamId ?? user.team_id, source_status: "Ch\u01B0a c\xF3" },
        // mẫu R&D thuộc team PT Sản Phẩm
        required: ["ref_url", "name", "source_status", "line", "product_group", "material", "stone"]
      } : {
        keys: ["images", "ref_url", "name", "ref_platform", "ref_metrics", "line", "product_group"],
        defaults: { approval: "B\u1EA3n nh\xE1p", team_id: null, source_status: user.role === "media" ? "\u0110\xE3 c\xF3 source" : "Ch\u01B0a c\xF3" },
        required: ["ref_url", "name", "line", "product_group"]
      }
    }),
    approved: async () => ({ ...approvedTable(ctx), add: null }),
    design: async () => ({ ...designTable(ctx), add: null }),
    orders: async () => ({ ...await ordersTable(ctx), add: isRndEditor(user) ? { cols: { st_code: pick } } : null }),
    media: async () => ({
      ...mediaTable(ctx),
      add: isRndEditor(user) || user.role === "media" || user.is_team_lead ? { cols: { st_code: pick } } : null
    }),
    traffic: async () => ({ ...await trafficTable(ctx), add: null }),
    win: async () => ({ ...await winTable(ctx), add: null }),
    effect: async () => ({ ...await effectTable(ctx), add: null })
  };
  const allowed = wsKeysFor(user.role);
  const valid = keys.filter((k) => k in build && allowed.includes(k));
  const built = (await Promise.all(valid.map((k) => build[k]()))).map((t, i) => user.role === "media" ? hideMoney(t, valid[i] === "collection") : t);
  const reached = (min) => ctx.products.filter((p) => p.stage && stageIndex(p.stage) >= stageIndex(min)).length;
  const counts = {
    "/rnd": reached("p0"),
    "/rnd/approved": reached("p1"),
    "/rnd/design-3d": ctx.design.size,
    "/rnd/orders": 0,
    // P2 = số mẫu đã vào sản xuất (Vẽ 3D + Đặt hàng gộp 1 tab)
    "/rnd/media": reached("p3"),
    "/rnd/traffic": reached("p4"),
    "/rnd/win": reached("p5"),
    "/rnd/commercial": reached("p6")
  };
  const tables = Object.fromEntries(valid.map((k, i) => [k, built[i]]));
  if (tables.collection) counts["/rnd"] = tables.collection.rows.length;
  if (tables.approved) counts["/rnd/approved"] = tables.approved.rows.length;
  if (tables.traffic) counts["/rnd/traffic"] = tables.traffic.rows.length;
  if (tables.win) counts["/rnd/win"] = tables.win.rows.length;
  if (tables.effect) counts["/rnd/commercial"] = tables.effect.rows.length;
  return { tables, counts, at: Date.now(), allowed };
}

// src/lib/rnd-workspace-page.ts
async function localRndWorkspacePage(user, sp) {
  const asked = (sp.keys ?? "").split(",").filter(Boolean);
  const allowed = wsKeysFor(user.role);
  const keys = asked.length ? allowed.filter((k) => asked.includes(k)) : [...allowed];
  const valid = keys.filter((k) => WS_KEYS.includes(k));
  return buildWorkspace(user, valid);
}

// src/lib/rnd-dashboard-page.ts
init_server_only();

// src/app/(dash)/rnd/dashboard/flow-evals.ts
init_server_only();
init_admin();
init_tags();
async function loadFlowEvals(f) {
  const [all, { data: people }] = await Promise.all([listEvaluations({ age: "new", from: f.from, to: f.to }), sb.core().from("profiles").select("id, team_id")]);
  const teamByUser = new Map((people ?? []).map((p) => [p.id, p.team_id ?? null]));
  const teamOf = (e) => e.product?.team_id ?? teamByUser.get(e.product?.created_by ?? "") ?? null;
  const pageScope = f.scope === "all" || f.scope === "mine" ? null : f.scope.split(",");
  const kept = all.filter((e) => e.age === "new" && e.first_post_date >= f.from && e.first_post_date <= f.to && (!f.teams.length || f.teams.includes(teamOf(e) ?? "")) && (!pageScope || e.videos.some((v) => pageScope.includes(v.channel_id))));
  const rnd = kept.filter((e) => !!e.product?.stage);
  const media = kept.filter((e) => isSystemTestCode(e.code, e.product?.created_by));
  const seen = /* @__PURE__ */ new Set();
  const both = [...rnd, ...media].filter((e) => seen.has(e.code) ? false : (seen.add(e.code), true));
  return { rnd, media, both };
}

// src/lib/rnd-dashboard-page.ts
init_channel_market();
init_data();

// src/lib/rnd-channel-traffic.ts
init_server_only();
init_next_cache();
init_admin();
init_cache_tags();
init_channel_market();
var zero = () => ({ posts: 0, views: 0, viewers: 0, comments: 0, reactions: 0, shares: 0 });
var ORDER = ["facebook", "instagram", "tiktok", "youtube"];
async function load(from, to, market) {
  const { data: chans, error } = await sb.social().from("channels").select("id, name, platform").eq("is_active", true).eq("is_rnd", true).order("name");
  if (error) throw error;
  const sel = marketForSql(market);
  const mk = sel ? await loadChannelMarkets() : null;
  const channels = (chans ?? []).filter((c) => !mk || (mk[c.id] ?? "vn") === sel);
  const byCh = new Map(channels.map((c) => [c.id, { ...zero(), id: c.id, name: c.name.trim(), platform: c.platform }]));
  if (channels.length) {
    const end = new Date(Date.parse(`${to}T00:00:00+07:00`) + 864e5).toISOString();
    const posts = await fetchAll((a, b) => sb.social().from("posts").select("channel_id, views, viewers, comments, reactions, shares").in("channel_id", channels.map((c) => c.id)).gte("published_at", `${from}T00:00:00+07:00`).lt("published_at", end).order("published_at").order("id").range(a, b));
    for (const p of posts) {
      const r = byCh.get(p.channel_id);
      if (!r) continue;
      r.posts += 1;
      r.views += Number(p.views ?? 0);
      r.viewers += Number(p.viewers ?? 0);
      r.comments += Number(p.comments ?? 0);
      r.reactions += Number(p.reactions ?? 0);
      r.shares += Number(p.shares ?? 0);
    }
  }
  const add = (t, r) => {
    t.posts += r.posts;
    t.views += r.views;
    t.viewers += r.viewers;
    t.comments += r.comments;
    t.reactions += r.reactions;
    t.shares += r.shares;
  };
  const byPlat = /* @__PURE__ */ new Map();
  const total = zero();
  for (const c of byCh.values()) {
    const p = byPlat.get(c.platform) ?? { ...zero(), platform: c.platform, channels: [] };
    byPlat.set(c.platform, p);
    p.channels.push(c);
    add(p, c);
    add(total, c);
  }
  const rank = (p) => ORDER.indexOf(p) + 1 || 99;
  const platforms = [...byPlat.values()].sort((a, b) => rank(a.platform) - rank(b.platform));
  for (const p of platforms) p.channels.sort((a, b) => b.views - a.views);
  return { platforms, total, channelCount: channels.length };
}
var rndTrafficCached = (from, to, market = "all") => unstable_cache(() => load(from, to, market), ["rnd-channel-traffic", "v2", from, to, market], { revalidate: 300, tags: [TAG.spuData, TAG.channels] })();

// src/lib/rnd-dash-cache.ts
init_server_only();
init_next_cache();

// src/lib/rnd-dashboard.ts
init_server_only();
init_admin();
init_session_worker();
init_channel_market();
init_pipeline();
init_pipeline_constants();
var DAY4 = 864e5;
var median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
var FUNNEL = [
  { stage: "p0", label: "S\u01B0u t\u1EA7m", step: "" },
  { stage: "p1", label: "\u0110\u01B0\u1EE3c duy\u1EC7t", step: "S\u01B0u t\u1EA7m \u2192 duy\u1EC7t" },
  { stage: "p2", label: "S\u1EA3n xu\u1EA5t m\u1EABu", step: "Duy\u1EC7t \u2192 b\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t" },
  { stage: "p3", label: "Ho\xE0n th\xE0nh m\u1EABu", step: "S\u1EA3n xu\u1EA5t \u2192 ho\xE0n th\xE0nh m\u1EABu" },
  { stage: "p4", label: "\u0110\xE3 quay video", step: "Ho\xE0n th\xE0nh m\u1EABu \u2192 video tr\xEAn tay \u0111\u1EA1t" },
  { stage: "p5", label: "Win", step: "\u0110\u0103ng video \u2192 h\u1EC7 th\u1ED1ng \u0111\xE1nh gi\xE1 Win" },
  { stage: "p6", label: "Th\u01B0\u01A1ng m\u1EA1i ho\xE1", step: "Win \u2192 duy\u1EC7t th\u01B0\u01A1ng m\u1EA1i ho\xE1" }
];
var STUCK_DAYS = { p0: 3, p1: 5, p2: 21, p3: 10, p4: 14, p5: 7, p6: 999 };
var NEXT = {
  p0: "Ch\u1EDD duy\u1EC7t m\u1EABu",
  p1: "Ch\u1EDD b\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t",
  p2: "Ch\u1EDD ho\xE0n th\xE0nh m\u1EABu",
  p3: "Ch\u1EDD quay video tr\xEAn tay",
  p4: "Ch\u1EDD \u0111\u0103ng video / k\u1EBFt qu\u1EA3 test",
  p5: "Ch\u1EDD duy\u1EC7t th\u01B0\u01A1ng m\u1EA1i ho\xE1",
  p6: ""
};
async function rndDashboard(user, f) {
  let q = sb.rnd().from("products").select("*").not("stage", "is", null);
  if (f.teams.length) q = q.in("team_id", f.teams);
  const pEvalSetting = Promise.resolve(sb.core().from("settings").select("value").eq("key", "evaluation").maybeSingle());
  const pRndChannels = Promise.resolve(sb.social().from("channels").select("id, name").eq("is_active", true).eq("is_rnd", true).order("name"));
  const { data, error } = await q;
  if (error) throw error;
  const allProducts = data ?? [];
  const items = allProducts.filter((p) => inRange(entryDate(p), f.from, f.to));
  const ids = allProducts.map((p) => p.id);
  const none = !ids.length;
  const [{ data: orders }, { data: media }, { data: decs }, { data: evs }, teams, { data: events }, names] = await Promise.all([
    none ? { data: [] } : sb.rnd().from("sample_orders").select("product_id, received_at, cost, cost_other, qty, status").in("product_id", ids),
    none ? { data: [] } : sb.rnd().from("media_requests").select("product_id, approval, done_at").in("product_id", ids),
    none ? { data: [] } : sb.rnd().from("current_decisions").select("product_id, result, decided_at").in("product_id", ids),
    items.some((p) => p.code) ? sb.rnd().from("evaluations").select("code, first_post_date, result, metrics").in("code", items.map((p) => p.code).filter(Boolean)) : { data: [] },
    getTeams(),
    none ? { data: [] } : sb.rnd().from("product_events").select("product_id, changes, created_at").eq("action", "stage_changed").in("product_id", ids),
    profileNames(allProducts.map((p) => p.created_by))
  ]);
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const by = (rows) => {
    const m = /* @__PURE__ */ new Map();
    for (const r of rows ?? []) m.set(r.product_id, [...m.get(r.product_id) ?? [], r]);
    return m;
  };
  const oBy = by(orders);
  const mBy = by(media);
  const dec = new Map((decs ?? []).map((d) => [d.product_id, d]));
  const evResult = new Map((evs ?? []).map((e) => [e.code, e.result]));
  const evMetrics = new Map((evs ?? []).map((e) => [e.code, e.metrics ?? {}]));
  const resOf = (p) => p.code ? evResult.get(p.code) : void 0;
  const evBy = by(events);
  const reachedAt = (p) => {
    const t = { p0: entryDate(p) };
    const ev = (s) => (evBy.get(p.id) ?? []).filter((e) => e.changes?.stage?.[1] === s).map((e) => e.created_at).sort()[0];
    const idx = stageIndex(p.stage);
    if (idx >= 1) t.p1 = p.approved_at ?? ev("p1");
    if (idx >= 2) t.p2 = ev("p2");
    if (idx >= 3) t.p3 = (oBy.get(p.id) ?? []).map((o2) => o2.received_at).filter(Boolean).sort()[0] ?? ev("p3");
    if (idx >= 4) t.p4 = (mBy.get(p.id) ?? []).map((m) => m.done_at).filter(Boolean).sort().at(-1) ?? ev("p4");
    if (idx >= 5) t.p5 = ev("p5");
    if (idx >= 6) t.p6 = dec.get(p.id)?.decided_at ?? ev("p6");
    if (!t[p.stage] && p.stage_at) t[p.stage] = p.stage_at;
    for (const k of Object.keys(t)) if (!t[k]) delete t[k];
    return t;
  };
  const reach = new Map(allProducts.map((p) => [p.id, reachedAt(p)]));
  const days2 = (a, b) => a && b ? Math.max(0, (Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / DAY4) : null;
  const decided = items.filter((p) => p.approval === "approved" || p.approval === "rejected").length;
  const approved = items.filter((p) => stageIndex(p.stage) >= 1).length;
  const tested = items.filter((p) => stageIndex(p.stage) >= 4).length;
  const wins = items.filter((p) => stageIndex(p.stage) >= 5).length;
  const kpi = {
    total: items.length,
    approved,
    decided,
    pending: items.filter((p) => p.stage === "p0" && p.approval === "pending" && !p.killed_at).length,
    approvalRate: decided ? approved / decided : null,
    wip: items.filter((p) => !p.killed_at && stageIndex(p.stage) >= 1 && stageIndex(p.stage) <= 3).length,
    video: items.filter((p) => stageIndex(p.stage) >= 4).length,
    wins,
    tested,
    winRate: tested ? wins / tested : null,
    killed: items.filter((p) => p.killed_at).length,
    fromMedia: items.filter((p) => p.entry_source === "media").length
  };
  const funnel = FUNNEL.map((s, i) => {
    const n = items.filter((p) => stageIndex(p.stage) >= i).length;
    const prev = i ? items.filter((p) => stageIndex(p.stage) >= i - 1).length : n;
    const ds = i ? items.map((p) => days2(reach.get(p.id)[FUNNEL[i - 1].stage], reach.get(p.id)[s.stage])).filter((x) => x !== null) : [];
    return { ...s, count: n, stepRate: i && prev ? n / prev : null, medianDays: median(ds) };
  });
  const today = (/* @__PURE__ */ new Date()).toISOString();
  const { data: evalSetting } = await pEvalSetting;
  const windowDays = Number(evalSetting?.value?.window_days ?? 14);
  const stuckAfter = { ...STUCK_DAYS, p4: windowDays };
  const stuck = items.filter((p) => !p.killed_at && p.stage !== "p6" && !(p.stage === "p0" && p.approval !== "pending")).map((p) => {
    const since = reach.get(p.id)[p.stage] ?? p.stage_at ?? p.created_at;
    return { id: p.id, st_code: p.st_code, name: p.name, stage: p.stage, next: NEXT[p.stage], days: Math.floor(days2(since, today) ?? 0) };
  }).filter((x) => x.days > stuckAfter[x.stage]).sort((a, b) => b.days - a.days);
  const bucket = (key, name) => ({ key, name, total: 0, approved: 0, video: 0, win: 0, tested: 0, sampleDays: null, sampleCost: 0 });
  const people = /* @__PURE__ */ new Map(), teamB = /* @__PURE__ */ new Map();
  for (const p of items) {
    const rows = [
      people.get(p.created_by ?? "?") ?? { ...bucket(p.created_by ?? "?", names.get(p.created_by ?? "") ?? "?"), _d: [] },
      teamB.get(p.team_id ?? "-") ?? { ...bucket(p.team_id ?? "-", p.team_id ? teamName.get(p.team_id) ?? "?" : "Ch\u01B0a g\u1EAFn team"), _d: [] }
    ];
    people.set(rows[0].key, rows[0]);
    teamB.set(rows[1].key, rows[1]);
    const r = reach.get(p.id);
    const sd = days2(r.p1, r.p3);
    const cost = (oBy.get(p.id) ?? []).reduce((t, o2) => t + orderCost(o2), 0);
    for (const b of rows) {
      b.total += 1;
      if (stageIndex(p.stage) >= 1) b.approved += 1;
      if (stageIndex(p.stage) >= 4) b.video += 1;
      if (stageIndex(p.stage) >= 4) b.tested += 1;
      if (stageIndex(p.stage) >= 5) b.win += 1;
      if (sd !== null) b._d.push(sd);
      b.sampleCost += cost;
    }
  }
  const finish = (m) => [...m.values()].map(({ _d, ...b }) => ({ ...b, sampleDays: median(_d) })).sort((a, b) => b.total - a.total);
  const showCost = isRndEditor(user) || canSeeProfit(user) || user.is_team_lead;
  const sampleCost = [...oBy.values()].flat().reduce((t, o2) => t + orderCost(o2), 0);
  const results = {
    win: items.filter((p) => stageIndex(p.stage) >= 4 && resOf(p) === "win").length,
    winTraffic: items.filter((p) => stageIndex(p.stage) >= 4 && resOf(p) === "win_traffic").length,
    winSp: items.filter((p) => resOf(p) === "win_sp").length,
    fail: items.filter((p) => stageIndex(p.stage) >= 4 && resOf(p) === "fail").length,
    testing: items.filter((p) => p.stage === "p4" && (!resOf(p) || resOf(p) === "testing") && !p.killed_at).length,
    sampleCost: showCost ? sampleCost : null,
    costPerWin: showCost && wins ? sampleCost / wins : null
  };
  const dim = (get) => {
    const m = /* @__PURE__ */ new Map();
    let missing = 0;
    for (const p of items) {
      if (stageIndex(p.stage) < 1) continue;
      const keys = get(p);
      if (!keys.length) {
        missing += 1;
        continue;
      }
      for (const k of keys) {
        const b = m.get(k) ?? { name: k, total: 0, approved: 0, video: 0, win: 0, res: { win: 0, wt: 0, fail: 0, testing: 0 } };
        b.total += 1;
        if (stageIndex(p.stage) >= 4) {
          const r = resOf(p);
          if (r === "win") b.res.win += 1;
          else if (r === "win_traffic") b.res.wt += 1;
          else if (r === "fail") b.res.fail += 1;
          else if (!p.killed_at) b.res.testing += 1;
        }
        if (stageIndex(p.stage) >= 1) b.approved += 1;
        if (stageIndex(p.stage) >= 4) b.video += 1;
        if (stageIndex(p.stage) >= 5) b.win += 1;
        m.set(k, b);
      }
    }
    return { rows: [...m.values()].sort((a, b) => b.total - a.total), missing };
  };
  const lines = dim((p) => (p.line ?? "").split(/\s*,\s*/).filter(Boolean));
  const groups = dim((p) => p.product_group ? [PRODUCT_GROUPS[p.product_group]] : []);
  const materials = dim((p) => p.material ? [p.material] : []);
  const stones = dim((p) => (p.stone ?? "").split(/\s*,\s*/).filter(Boolean));
  const mean = (xs) => xs.length ? xs.reduce((t, v) => t + v, 0) / xs.length : null;
  const priced = items.filter((p) => Number(p.expected_price) > 0), costed = items.filter((p) => Number(p.expected_cost) > 0);
  const both = items.filter((p) => Number(p.expected_price) > 0 && Number(p.expected_cost) > 0);
  const price = {
    avgPrice: mean(priced.map((p) => Number(p.expected_price))),
    pricedCount: priced.length,
    avgCost: showCost ? mean(costed.map((p) => Number(p.expected_cost))) : null,
    margin: showCost ? mean(both.map((p) => (Number(p.expected_price) - Number(p.expected_cost)) / Number(p.expected_price))) : null
  };
  const killReason = (() => {
    const m = /* @__PURE__ */ new Map();
    for (const p of items) if (p.killed_at) m.set(p.kill_reason ?? "Ch\u01B0a ghi l\xFD do", (m.get(p.kill_reason ?? "Ch\u01B0a ghi l\xFD do") ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  })();
  const inPeriod = (p, s) => {
    const d = reach.get(p.id)[s];
    return !!d && inRange(d, f.from, f.to);
  };
  const approvedCohort = allProducts.filter((p) => inPeriod(p, "p1"));
  const reachedList = (stage) => stage === "p0" ? allProducts.filter((p) => inPeriod(p, "p0")) : approvedCohort.filter((p) => stageIndex(p.stage) >= stageIndex(stage));
  const reachedIn = (stage) => reachedList(stage).length;
  const brief = (p, date) => ({
    id: p.id,
    st_code: p.st_code,
    code: p.code,
    name: p.name,
    team: p.team_id ? teamName.get(p.team_id) ?? null : null,
    stage: p.stage,
    killed: !!p.killed_at,
    date: date ?? null,
    image: p.image_paths?.[0] ?? null
  });
  const stageLists = Object.fromEntries(STAGES.map((s) => [s, {
    reached: reachedList(s).map((p) => brief(p, reach.get(p.id)[s])).sort((a, b) => String(b.date).localeCompare(String(a.date))),
    here: allProducts.filter((p) => p.stage === s && !p.killed_at).map((p) => brief(p, reach.get(p.id)[s] ?? p.stage_at)).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  }]));
  const stageCounts = STAGES.map((stage) => ({
    stage,
    next: NEXT[stage],
    count: reachedIn(stage),
    here: allProducts.filter((p) => p.stage === stage && !p.killed_at).length,
    stuck: stuck.filter((x) => x.stage === stage).length
  }));
  const condOf = (list) => {
    const m = list.map((p) => p.code ? evMetrics.get(p.code) : void 0).filter((x) => !!x);
    const avg = (k) => m.length ? m.reduce((t, x) => t + Number(x[k] ?? 0), 0) / m.length : null;
    return { n: list.length, videos: avg("videos"), views: avg("views"), sold: avg("qty_net") };
  };
  const reachedP4 = items.filter((p) => stageIndex(p.stage) >= 4);
  const winCond = {
    win: condOf(reachedP4.filter((p) => stageIndex(p.stage) >= 5)),
    rest: condOf(reachedP4.filter((p) => stageIndex(p.stage) === 4))
  };
  const { data: rndCh, error: rndErr } = await pRndChannels;
  const mSel = marketForSql(f.market);
  const mk = mSel ? await loadChannelMarkets() : null;
  const rndChannels = (rndErr ? [] : rndCh ?? []).filter((c) => !mk || (mk[c.id] ?? "vn") === mSel);
  const needPost = items.filter((p) => stageIndex(p.stage) >= 3 && !p.killed_at);
  const needCodes = needPost.map((p) => p.code).filter((c) => !!c);
  const posted = /* @__PURE__ */ new Map();
  const winCodes = new Set(needPost.filter((p) => stageIndex(p.stage) >= 5 && p.code).map((p) => p.code));
  const videosOn = /* @__PURE__ */ new Map();
  const winVideosOn = /* @__PURE__ */ new Map();
  let videos = 0, winVideos = 0;
  if (rndChannels.length && needCodes.length) {
    const posts = await fetchAll((a, b) => sb.social().from("posts").select("channel_id, product_codes, kind").in("channel_id", rndChannels.map((c) => c.id)).overlaps("product_codes", needCodes).order("id").range(a, b));
    for (const po of posts) {
      const mine = po.product_codes.filter((c) => needCodes.includes(c));
      for (const c of mine) posted.set(c, (posted.get(c) ?? /* @__PURE__ */ new Set()).add(po.channel_id));
      if (mine.length && (po.kind === "video" || po.kind === "reel")) {
        videos += 1;
        videosOn.set(po.channel_id, (videosOn.get(po.channel_id) ?? 0) + 1);
        if (mine.some((c) => winCodes.has(c))) {
          winVideos += 1;
          winVideosOn.set(po.channel_id, (winVideosOn.get(po.channel_id) ?? 0) + 1);
        }
      }
    }
  }
  const onAny = needPost.filter((p) => p.code && (posted.get(p.code)?.size ?? 0) > 0);
  const p4cover = {
    total: needPost.length,
    anyChannel: onAny.length,
    videos,
    winVideos,
    channels: rndChannels.map((c) => ({ id: c.id, name: c.name, posted: needPost.filter((p) => p.code && posted.get(p.code)?.has(c.id)).length, videos: videosOn.get(c.id) ?? 0, winVideos: winVideosOn.get(c.id) ?? 0 })),
    missing: needPost.filter((p) => !p.code || !posted.get(p.code)?.size).map((p) => ({
      id: p.id,
      st_code: p.st_code,
      name: p.name,
      stage: p.stage,
      noCode: !p.code,
      days: Math.floor(days2(reach.get(p.id)[p.stage] ?? p.stage_at ?? p.created_at, today) ?? 0)
    })).sort((a, b) => b.days - a.days),
    hasChannels: rndChannels.length > 0
  };
  return { kpi, stageCounts, stageLists, funnel, stuck, winCond, p4cover, people: finish(people), teams: finish(teamB), results, lines, groups, materials, stones, price, killReason, teams_list: teams, showCost };
}
async function winNotices(team, days2 = 14) {
  const since = new Date(Date.now() - days2 * DAY4).toISOString();
  const recent = async () => {
    const { data: decs2 } = await sb.rnd().from("current_decisions").select("product_id, result, decided_at, decided_by").in("result", ["win", "win_traffic", "win_sp"]).gte("decided_at", since).order("decided_at", { ascending: false }).limit(30);
    const ids = (decs2 ?? []).map((d) => d.product_id);
    if (!ids.length) return { decs: decs2 ?? [], prods: [] };
    let pq = sb.rnd().from("products").select("id, st_code, code, name, image_paths, team_id, killed_at").in("id", ids);
    if (team) pq = pq.eq("team_id", team);
    const { data: prods2 } = await pq;
    return { decs: decs2 ?? [], prods: prods2 ?? [] };
  };
  const waiting2 = async () => {
    let wq = sb.rnd().from("products").select("id, code").eq("stage", "p4").is("killed_at", null).not("code", "is", null);
    if (team) wq = wq.eq("team_id", team);
    const { data: p4 } = await wq;
    if (!p4?.length) return 0;
    const [{ data: ev }, { data: decided }] = await Promise.all([
      sb.rnd().from("evaluations").select("code, result").in("code", p4.map((p) => p.code)).in("result", ["win", "win_traffic", "win_sp"]),
      sb.rnd().from("current_decisions").select("product_id").in("product_id", p4.map((p) => p.id))
    ]);
    const done = new Set((decided ?? []).map((d) => d.product_id));
    const winCodes = new Set((ev ?? []).map((e) => e.code));
    return p4.filter((p) => winCodes.has(p.code) && !done.has(p.id)).length;
  };
  const [{ decs, prods }, pending] = await Promise.all([recent(), waiting2()]);
  const byId = new Map(prods.filter((p) => !p.killed_at).map((p) => [p.id, p]));
  const list = decs.filter((d) => byId.has(d.product_id));
  const [names, imgs] = await Promise.all([
    profileNames(list.map((d) => d.decided_by)),
    signImages(list.map((d) => byId.get(d.product_id).image_paths[0]).filter(Boolean))
  ]);
  const wins = list.map((d) => {
    const p = byId.get(d.product_id);
    const first = p.image_paths[0];
    return {
      id: p.id,
      st_code: p.st_code,
      code: p.code,
      name: p.name,
      result: d.result,
      decided_at: d.decided_at,
      by: d.decided_by ? names.get(d.decided_by) ?? null : null,
      image: first ? imgs[first] ?? null : null
    };
  });
  return { wins, pending, days: days2 };
}

// src/lib/test-costs.ts
init_server_only();
init_admin();
init_rnd_options();
init_pipeline();
async function testCostReport(f) {
  let q = sb.rnd().from("products").select("*").not("stage", "is", null);
  if (f.teams.length) q = q.in("team_id", f.teams);
  const { data, error } = await q;
  if (error) throw error;
  const all = data ?? [];
  const ids = all.map((p) => p.id);
  const [{ data: orders }, { data: evs }, options, teams, { data: p1ev }] = await Promise.all([
    ids.length ? sb.rnd().from("sample_orders").select("product_id, cost, cost_other, qty, status, ordered_at").in("product_id", ids) : { data: [] },
    ids.length ? sb.rnd().from("evaluations").select("code, result").in("code", all.map((p) => p.code).filter(Boolean)) : { data: [] },
    getRndOptions(),
    getTeams(),
    // Ngày duyệt: approved_at; mẫu cũ thiếu thì lấy lần đầu lên P1 trong nhật ký
    ids.length ? sb.rnd().from("product_events").select("product_id, changes, created_at").eq("action", "stage_changed").in("product_id", ids) : { data: [] }
  ]);
  const p1At = /* @__PURE__ */ new Map();
  for (const e of p1ev ?? []) {
    const st = e.changes?.stage;
    if (st?.[1] === "p1" && (!p1At.has(e.product_id) || e.created_at < p1At.get(e.product_id))) p1At.set(e.product_id, e.created_at);
  }
  const approvedIn = (p) => {
    const d = p.approved_at ?? p1At.get(p.id);
    return !!d && p.stage !== "p0" && inRange(d, f.from, f.to);
  };
  const cancelled = flagged(options.order_status, "cancel"), doneSt = flagged(options.order_status, "done");
  const noCost = /* @__PURE__ */ new Set();
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const res = new Map((evs ?? []).map((e) => [e.code, e.result]));
  const cost = /* @__PURE__ */ new Map();
  for (const o2 of orders ?? []) {
    if (cancelled.includes(o2.status)) continue;
    if ((doneSt.includes(o2.status) || o2.status === "Ho\xE0n th\xE0nh") && !(Number(o2.cost) > 0)) noCost.add(o2.product_id);
    const c = cost.get(o2.product_id) ?? { sample: 0, other: 0 };
    c.sample += orderMakeCost(o2);
    c.other += orderOtherCost(o2);
    cost.set(o2.product_id, c);
  }
  const items = all.filter((p) => approvedIn(p) && (cost.has(p.id) || Number(p.ads_cost ?? 0) > 0 || Number(p.video_cost ?? 0) > 0));
  const rows = items.map((p) => {
    const c = cost.get(p.id) ?? { sample: 0, other: 0 }, r = p.code ? res.get(p.code) : void 0;
    const result = ["win", "win_traffic", "win_sp"].includes(r ?? "") ? "win" : r === "fail" || p.killed_at ? "fail" : "testing";
    const ads = Number(p.ads_cost ?? 0), video = Number(p.video_cost ?? 0);
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      team: p.team_id ? teamName.get(p.team_id) ?? null : null,
      source: p.entry_source === "media" ? "Media test" : "R&D",
      sample: c.sample,
      other: c.other,
      ads,
      video,
      total: c.sample + c.other + ads + video,
      result
    };
  }).sort((a, b) => b.total - a.total);
  const group = (name, rs) => {
    const total2 = rs.reduce((n, r) => n + r.total, 0), wins2 = rs.filter((r) => r.result === "win").length, fails = rs.filter((r) => r.result === "fail").length;
    const failCost = rs.filter((r) => r.result === "fail").reduce((n, r) => n + r.total, 0);
    return { name, samples: rs.length, total: total2, wins: wins2, fails, perWin: wins2 ? total2 / wins2 : null, perFail: fails ? failCost / fails : null };
  };
  const by = (key) => {
    const m = /* @__PURE__ */ new Map();
    for (const r of rows) m.set(key(r), [...m.get(key(r)) ?? [], r]);
    return [...m].map(([k, rs]) => group(k, rs)).sort((a, b) => b.total - a.total);
  };
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const total = rows.reduce((n, r) => n + r.total, 0), wins = rows.filter((r) => r.result === "win").length;
  const wasted = rows.filter((r) => r.result === "fail").reduce((n, r) => n + r.total, 0);
  return {
    totals: {
      total,
      samples: rows.length,
      perSample: rows.length ? total / rows.length : null,
      perWin: wins ? total / wins : null,
      wasted,
      wastedPct: total ? wasted / total * 100 : null,
      sample: sum("sample"),
      other: sum("other"),
      ads: sum("ads"),
      video: sum("video")
    },
    byTeam: by((r) => r.team ?? "Ch\u01B0a g\u1EAFn team"),
    bySource: by((r) => r.source),
    rows,
    missingCost: items.filter((p) => noCost.has(p.id)).map((p) => ({ id: p.id, st_code: p.st_code ?? null, code: p.code, name: p.name }))
  };
}

// src/lib/rnd-dash-cache.ts
init_session_worker();
var keyOf = (f) => [f.from, f.to, [...f.teams].sort().join(","), f.market ?? "all"];
function rndDashboardCached(user, f) {
  const showCost = isRndEditor(user) || canSeeProfit(user) || user.is_team_lead;
  return unstable_cache(() => rndDashboard(user, f), ["rnd-dashboard", "v7", String(showCost), ...keyOf(f)], { revalidate: 300 })();
}
function testCostReportCached(f) {
  return unstable_cache(() => testCostReport(f), ["rnd-test-cost", "v6", ...keyOf(f)], { revalidate: 300 })();
}

// src/lib/rnd-dashboard-page.ts
init_pipeline();
init_spu_rules();
init_spu_dash();
init_spu_data();
init_video_win_data();
init_spu_winflags();

// src/lib/spu-win.ts
init_server_only();
init_next_cache();
init_admin();
init_cache_tags();
init_daily_sales();
init_spu_alias();
init_tags();

// src/lib/video-win.ts
function videoWinOf(f, kpi) {
  if (f.unknown) return false;
  const views = Number(f.views) || 0;
  const viewers = f.viewers === null || f.viewers === void 0 ? Math.round(views * 0.65) : Number(f.viewers) || 0;
  return rulesPass(checkRules(kpi.rules, buildMetrics({ views, viewers, reactions: Math.round(views * 0.02), clicks: Math.round(views * 0.015), qty_net: 0, posts: 1, videos: 1 })), kpi.match);
}

// src/lib/spu-win.ts
init_video_win_data();
init_vn_date();
var DAY7 = 864e5;
var vnDay4 = (iso) => VN_DAY_FMT.format(new Date(iso));
var addDays4 = (d, n) => new Date(Date.parse(d) + n * DAY7).toISOString().slice(0, 10);
var WEEK = 7 * DAY7;
var postWeek = unstable_cache(async (fromDay, toDay, pageIds) => {
  const rows = await fetchAll((a, b) => {
    let q = sb.social().from("posts").select("id, viewers, channel_id, published_at, kind, product_codes, views, comments").neq("product_codes", "{}").gte("published_at", `${fromDay}T00:00:00+07:00`).lte("published_at", `${toDay}T23:59:59+07:00`);
    if (pageIds) q = q.in("channel_id", pageIds.length ? pageIds : ["-"]);
    return q.order("published_at").order("id").range(a, b);
  });
  return rows.map((r) => [r.id, r.viewers, r.channel_id, r.published_at, r.kind, r.product_codes, r.views, r.comments]);
}, ["spu-win-posts", "v1"], { tags: [TAG.spuData], revalidate: 21600 });
async function loadPostsCached(from, to, pageIds) {
  const ids = pageIds ? [...pageIds].sort() : null;
  const start = Math.floor(Date.parse(from) / WEEK) * WEEK, end = Date.parse(to);
  const parts = [];
  for (let t = start; t <= end; t += WEEK) parts.push(postWeek(new Date(t).toISOString().slice(0, 10), new Date(t + WEEK - DAY7).toISOString().slice(0, 10), ids));
  const lo = Date.parse(`${from}T00:00:00+07:00`), hi = Date.parse(`${to}T23:59:59+07:00`);
  const out = [];
  for (const part of await Promise.all(parts)) for (const r of part) {
    const ms = Date.parse(r[3]);
    if (ms >= lo && ms <= hi) out.push({ id: r[0], viewers: r[1], channel_id: r[2], published_at: r[3], kind: r[4], product_codes: r[5], views: r[6], comments: r[7] });
  }
  return out;
}
function trafficOf(posts, wr) {
  const first = /* @__PURE__ */ new Map();
  for (const p of posts) for (const c of p.product_codes) {
    const d = vnDay4(p.published_at);
    if (!first.has(c) || d < first.get(c)) first.set(c, d);
  }
  const out = /* @__PURE__ */ new Map();
  for (const [c, d] of first) out.set(c, { first: d, views: 0, comments: 0, win: false });
  for (const p of posts) {
    const d = vnDay4(p.published_at);
    for (const c of p.product_codes) {
      const o2 = out.get(c);
      if (d <= addDays4(o2.first, wr.traffic.days - 1)) {
        o2.views += Number(p.views ?? 0);
        o2.comments += Number(p.comments ?? 0);
      }
    }
  }
  for (const o2 of out.values()) o2.win = o2.views >= wr.traffic.views && o2.comments >= wr.traffic.comments;
  return out;
}
async function spuWinStats(f) {
  const refsP = Promise.all([
    sb.social().from("channels").select("id, team_id").eq("is_active", true),
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name")
  ]);
  const tablesP = Promise.all([
    fetchAll((a, b) => sb.rnd().from("evaluations").select("code, age").order("code").range(a, b)),
    fetchAll((a, b) => sb.rnd().from("products").select("code, name, sapo_code, stage, created_by").not("code", "is", null).order("code").range(a, b))
  ]);
  const teamChannels = f.pageIds;
  const allP = loadPostsCached(f.from, f.to, teamChannels);
  const [[{ data: chRaw }, { data: teamRaw }], allRaw, [evAll, prAll], aliases] = await Promise.all([refsP, allP, tablesP, loadSpuAliases()]);
  const canon = canonOf(aliases);
  const all = canonPosts(aliases, allRaw);
  const chTeam = new Map((chRaw ?? []).map((c) => [c.id, c.team_id ?? null]));
  const traffic = trafficOf(all, f.winRules);
  const codes = [...traffic.keys()];
  const sysTest = new Set(prAll.filter((p) => isSystemTestCode(p.code, p.created_by)).map((p) => p.code));
  const newCodes = new Set(codes.filter((c) => sysTest.has(c)));
  const sapo = /* @__PURE__ */ new Map();
  const info = /* @__PURE__ */ new Map();
  for (const e of evAll) if (e.age === "new" && traffic.has(e.code)) newCodes.add(e.code);
  for (const p of prAll) {
    if (!traffic.has(p.code)) continue;
    info.set(p.code, { name: String(p.name ?? p.code), rnd: !!p.stage && !isTestCode(p.code) });
    if (p.stage) newCodes.add(p.code);
    if (p.sapo_code) sapo.set(p.code, String(p.sapo_code).toUpperCase());
  }
  const salesCode = (c) => sapo.get(c) ?? c.toUpperCase();
  const teams = (teamRaw ?? []).map((t) => {
    const mine = all.filter((p) => chTeam.get(p.channel_id) === t.id);
    const vids = mine.filter((p) => p.kind === "video" || p.kind === "reel");
    const tr = trafficOf(mine, f.winRules);
    const withVideo = new Set(vids.flatMap((p) => p.product_codes));
    const winCodes = [...withVideo].filter((c) => tr.get(c)?.win).length;
    return {
      id: t.id,
      name: t.name,
      videos: vids.length,
      codes: withVideo.size,
      views: vids.reduce((n, p) => n + Number(p.views ?? 0), 0),
      winCodes,
      winRate: withVideo.size ? winCodes / withVideo.size : null
    };
  }).filter((t) => f.teams.length ? f.teams.includes(t.id) : true).sort((a, b) => b.videos - a.videos);
  const stockCtx = await f.stockInfo;
  const st = stockCtx?.stockStatus ?? /* @__PURE__ */ new Map();
  const teamName = new Map((teamRaw ?? []).map((t) => [t.id, t.name]));
  const teamOrder = (teamRaw ?? []).map((t) => t.id).filter((id) => f.teams.length ? f.teams.includes(id) : true);
  const isVideo = (p) => p.kind === "video" || p.kind === "reel";
  const isRnd = (c) => !!info.get(c)?.rnd;
  const breakdown = teamOrder.map((id) => {
    const vids = all.filter((p) => isVideo(p) && chTeam.get(p.channel_id) === id);
    const has = (fn) => vids.filter((p) => p.product_codes.some(fn)).length;
    return { id, name: teamName.get(id), total: vids.length, bad: has((c) => st.get(c) === "bad"), slow: has((c) => st.get(c) === "slow"), hot: has((c) => st.get(c) === "hot"), test: has((c) => sysTest.has(c)), rnd: has(isRnd) };
  }).sort((a, b) => b.total - a.total);
  const push = /* @__PURE__ */ new Map();
  const pushVideos = all.filter((p) => {
    const tid = chTeam.get(p.channel_id);
    return isVideo(p) && !!tid && teamOrder.includes(tid) && p.product_codes.some(isRnd);
  });
  const first3d = await loadFirstDays(pushVideos.map((p) => p.id), f.winRules.traffic.days);
  for (const p of pushVideos) {
    const tid = chTeam.get(p.channel_id);
    const d = first3d.get(p.id);
    const win = videoWinOf(d ?? { views: Number(p.views ?? 0), viewers: p.viewers }, f.videoWin);
    for (const c of new Set(p.product_codes)) {
      if (!isRnd(c)) continue;
      const k = `${tid}\0${c}`, r = push.get(k) ?? { teamId: tid, team: teamName.get(tid), code: c.toUpperCase(), name: info.get(c).name, videos: 0, winVideos: 0, qty: 0, verdict: null };
      r.videos += 1;
      if (win) r.winVideos += 1;
      push.set(k, r);
    }
  }
  const pushCodes = [...new Set([...push.values()].map((r) => r.code))];
  if (pushCodes.length) {
    const rows = await loadDailySales({
      codes: expandCodes(aliases, [...new Set(pushCodes.map((c) => canon(salesCode(c))))]),
      from: f.from,
      to: f.to,
      channels: f.channels.length ? f.channels : void 0,
      pageIds: teamChannels ? teamChannels.length ? teamChannels : ["-"] : void 0
    });
    const net = /* @__PURE__ */ new Map();
    for (const r of rows) {
      const t = chTeam.get(r.page_id), c = canon(r.code);
      if (t) net.set(`${t}\0${c}`, (net.get(`${t}\0${c}`) ?? 0) + Number(r.qty_sold) - Number(r.qty_returned));
    }
    for (const r of push.values()) r.qty = net.get(`${r.teamId}\0${canon(salesCode(r.code))}`) ?? 0;
  }
  const wf = await f.winFlags?.(pushCodes);
  for (const r of push.values()) {
    const wt = !!wf?.wt.has(r.code), od = !!wf?.order.has(r.code);
    r.verdict = wt && od ? "star" : od ? "win" : wt ? "wintraffic" : null;
  }
  const order = new Map(teamOrder.map((id, i) => [id, i]));
  const pushRows = [...push.values()].sort((a, b) => order.get(a.teamId) - order.get(b.teamId) || b.videos - a.videos || b.qty - a.qty);
  return {
    // S1 = SPU Active có video trong kỳ (stockCtx.s1Codes, lib/spu-dash); chia mới / cũ theo đánh giá + quy trình R&D + mã test
    s1: (() => {
      const list = stockCtx ? [...stockCtx.s1Codes] : codes;
      const fresh = list.filter((c) => newCodes.has(c)).length;
      return { newCodes: fresh, oldCodes: list.length - fresh };
    })(),
    teams,
    breakdown,
    push: pushRows
  };
}

// src/lib/rnd-dashboard-page.ts
init_session_worker();

// src/lib/team-scope.ts
init_server_only();
init_admin();
init_data();
var limitAccounts = (accounts, scope) => scope.limited ? accounts.filter((a) => scope.channelIds.includes(a.id)) : accounts;
function scopedPageIds(f, accounts, scope) {
  const picked = scopePageIds(f, accounts.map((a) => a.id));
  if (!scope.limited) return picked;
  const mine = new Set(accounts.map((a) => a.id));
  return (picked ?? [...mine]).filter((id) => mine.has(id));
}

// src/lib/rnd-dashboard-page.ts
function wireJson(value) {
  if (value instanceof Set) return [...value].sort();
  if (value instanceof Map) return Object.fromEntries([...value].map(([k, v]) => [k, wireJson(v)]));
  if (Array.isArray(value)) return value.map(wireJson);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, wireJson(v)]));
  }
  return value;
}
var one2 = (sp, k) => sp[k] || void 0;
async function loadSpuAlertEnrich(dash) {
  if (!dash?.vids?.items?.length) return null;
  const ids = dash.vids.items.slice(0, 10).map(({ x }) => x.id);
  const [vidDetail, first3d] = await Promise.all([loadVideoDetails(ids), loadFirstDays(ids, 3)]);
  return { vidDetail: Object.fromEntries(vidDetail), first3d: Object.fromEntries(first3d) };
}
async function localRndDashboardPage(user, sp) {
  const isMedia = user.role === "media";
  const view = one2(sp, "view") === "test" ? "test" : one2(sp, "view") === "rnd" && !isMedia ? "rnd" : "overview";
  const team = one2(sp, "team") ?? null;
  if (view === "test") {
    return {
      view: "test",
      isMedia,
      userName: user.full_name,
      notices: isMedia ? null : await winNotices(team)
    };
  }
  const f = parseFilters(sp);
  const market = parseMarket(one2(sp, "market"));
  const canSeeCost = isRndEditor(user) || canSeeProfit(user) || user.is_team_lead;
  const pSpu = loadSpuRules();
  const isRndView = view === "rnd";
  const pDash = isRndView ? rndDashboardCached(user, { from: f.from, to: f.to, teams: f.teams, market }) : Promise.resolve(null);
  const pCost = isRndView && canSeeCost ? testCostReportCached({ from: f.from, to: f.to, teams: f.teams, market }) : Promise.resolve(null);
  const pVideoWin = loadVideoWinRules();
  const pFlow = isRndView ? loadFlowEvals(f) : Promise.resolve(null);
  const pTraffic = isRndView ? rndTrafficCached(f.from, f.to, market).catch(() => null) : Promise.resolve(null);
  const scope = { limited: false, teamId: user.team_id, teamName: null, channelIds: [] };
  const [teams, rawAccounts] = await Promise.all([getTeams(true), getAccounts()]);
  const accounts = limitByTeams(limitAccounts(rawAccounts.filter((a) => a.platform === "facebook" || a.platform === "instagram" || a.platform === "tiktok"), scope), f);
  const pageIdsBase = scopedPageIds(f, accounts, scope);
  const markets = await loadChannelMarkets();
  const poolIds = rawAccounts.map((a) => a.id);
  const pageIds = market === "all" ? pageIdsBase : (pageIdsBase ?? poolIds).filter((id) => (markets[id] ?? "vn") === market);
  const spuRules = await pSpu;
  const periodDays = Math.max(1, daysBetween(f.from, f.to)), periodEnd = Math.max(0, daysBetween(f.to, todayVN()) - 1);
  const teamNames = teams.filter((t) => f.teams.includes(t.id)).map((t) => t.name);
  const videoWinRule = await pVideoWin;
  const rndWinP = isRndView ? (codes) => loadLaunchWinFlagsByMarket({ codes, from: new Date(Date.parse(todayVN()) - 400 * 864e5).toISOString().slice(0, 10), to: todayVN(), pageIds: pageIdsBase, poolIds, markets, market, channels: f.channels, rules: spuRules.win }) : null;
  const dashP = isRndView ? null : loadRollingWinByMarket({ pageIds: pageIdsBase, poolIds, markets, market, channels: f.channels, rules: spuRules.win }).then((winFlags) => loadDashSpu({ today: todayVN(), days: periodDays, endAge: periodEnd, teams: teamNames, pageIds, rules: spuRules, limit: 8, win: winFlags }));
  const [dashN, dN, win, costReport] = await Promise.all([
    dashP,
    pDash,
    spuWinStats({ from: f.from, to: f.to, teams: f.teams, pageIds, channels: f.channels, winRules: spuRules.win, videoWin: videoWinRule, winFlags: rndWinP ?? void 0, stockInfo: dashP ? dashP.then((x) => ({ stockStatus: x.stockStatus, s1Codes: x.s1Codes })) : void 0 }),
    pCost
  ]);
  const [videoWin, flowN, rndTraffic] = await Promise.all([pVideoWin, pFlow, pTraffic]);
  const monthly = daysBetween(f.from, f.to) >= 28 && daysBetween(f.from, f.to) <= 31;
  const spuAlertEnrich = !isRndView && dashN ? await loadSpuAlertEnrich(dashN) : null;
  return {
    view,
    isMedia,
    userName: user.full_name,
    notices: null,
    filters: f,
    market,
    teams,
    accounts,
    dash: dashN ? wireJson(dashN) : dashN,
    d: dN,
    win,
    costReport,
    flow: flowN,
    rndTraffic,
    videoWin,
    spuRules,
    monthly,
    canSeeCost,
    spuAlertEnrich
  };
}

// src/lib/rnd-milestone-page.ts
init_server_only();
init_data();
init_pipeline_constants();
async function localRndMilestonePage(user, sp) {
  const f = parseFilters(sp);
  const stage = STAGES.includes(sp.stage) ? sp.stage : "p0";
  const here = sp.here === "1";
  const asList = sp.view === "list";
  const d = await rndDashboardCached(user, { from: f.from, to: f.to, teams: f.teams });
  const list = d.stageLists[stage][here ? "here" : "reached"];
  const thumbs = await signThumbs(list.map((p) => p.image).filter((x) => !!x));
  const stageCounts = Object.fromEntries(
    STAGES.map((s) => [s, d.stageLists[s][here ? "here" : "reached"].length])
  );
  return { filters: f, stage, here, asList, list, thumbs, stageCounts, userName: user.full_name };
}

// src/lib/rnd-kanban-page.ts
init_server_only();
init_pipeline();

// src/lib/kpi.ts
init_server_only();
init_admin();
init_paging();
init_session_worker();
init_kpi_constants();
async function listGoals(includeInactive = false) {
  let q = sb.rnd().from("goals").select("*").order("sort_order").order("code");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
async function listTemplates(includeInactive = false) {
  let q = sb.rnd().from("kpi_templates").select("id, name, goal_code, line, campaign, rules, match, min_days, min_views, duration_days, is_default, is_active, updated_at").order("goal_code").order("is_default", { ascending: false }).order("name");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
var withResult = (s) => {
  const { decisions, ...rest } = s;
  const latest = [...decisions ?? []].sort((a, b) => b.decided_at.localeCompare(a.decided_at))[0];
  return { ...rest, result: latest?.result ?? null };
};
async function listSessions(productId) {
  const { data, error } = await sb.rnd().from("test_sessions").select("*, decisions(result, decided_at)").eq("product_id", productId).order("start_date", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw error;
  const rows = data;
  const names = await profileNames(rows.map((r) => r.created_by));
  return rows.map((r) => ({ ...withResult(r), creator: r.created_by && names.has(r.created_by) ? { full_name: names.get(r.created_by) } : null }));
}
async function latestSessions(productIds) {
  if (!productIds.length) return {};
  const rows = await inChunks(productIds, (c) => sb.rnd().from("test_sessions").select("*, decisions(result, decided_at)").in("product_id", c).order("created_at", { ascending: false }));
  const out = {};
  for (const s of rows.map(withResult)) out[s.product_id] ??= s;
  return out;
}

// src/lib/rnd-kanban-page.ts
init_data();
init_session_worker();
async function localRndKanbanPage(user, sp) {
  const v = sp.view;
  const view = v === "codes" || v === "killed" ? v : "board";
  const team = sp.team || null;
  const mine = sp.mine === "1";
  const editor = isRndEditor(user);
  const status = sp.status || void 0;
  if (view === "codes") {
    const products = await listRndProducts(status);
    const [stats, images2, catalog, sessions, goals] = await Promise.all([
      getCardStats(products),
      signImages(products.map((p) => p.image_paths[0]).filter(Boolean)),
      getProductInfo(products.map((p) => p.sapo_code ?? p.code)),
      latestSessions(products.map((p) => p.id)),
      listGoals(true)
    ]);
    const evals2 = await getEvaluationsByProduct(products.map((p) => p.id));
    return { view: "codes", editor, status: status ?? null, products, stats, images: images2, catalog, sessions, goals, evals: evals2 };
  }
  const [items, teams] = await Promise.all([listPipeline({ team, mine: mine ? user.id : null, killed: view === "killed" }), getTeams()]);
  const p4Codes = items.filter((i) => i.stage === "p4" && i.code).map((i) => i.code);
  const [images, evals, cover] = await Promise.all([
    signImages(items.map((i) => i.image_paths[0]).filter(Boolean)),
    getEvaluationsByProduct(items.filter((i) => i.stage === "p4" || i.stage === "p5").map((i) => i.id)),
    channelCoverage(p4Codes)
  ]);
  return {
    view,
    team,
    mine,
    editor,
    items,
    teams,
    images,
    evals,
    cover: {
      channels: cover.channels,
      posted: Object.fromEntries([...cover.posted].map(([k, s]) => [k, [...s]]))
    }
  };
}

// src/lib/rnd-detail-page.ts
init_server_only();
init_code_links();

// src/lib/commercial-eval.ts
init_server_only();
init_admin();
init_daily_sales();
init_tags();
init_rnd_options();
init_pipeline();
init_code_links();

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
var ceilTo = (n, step) => Math.ceil(n / step) * step;
function evaluateCommercialMath(i, r) {
  const missing = [];
  if (i.price === null) missing.push("ch\u01B0a c\xF3 gi\xE1 b\xE1n");
  if (i.unitCost === null) missing.push("ch\u01B0a c\xF3 gi\xE1 v\u1ED1n");
  if (!i.launchDate) missing.push("ch\u01B0a c\xF3 ng\xE0y m\u1EDF b\xE1n");
  const sunk = i.sampleCost + i.adsCost + i.videoCost;
  const ops = i.opsCost ?? (i.price !== null ? i.price * r.opsRatePct / 100 : null);
  const unitMargin = i.price !== null && i.unitCost !== null && ops !== null ? i.price - i.unitCost - ops : null;
  const marginPct = unitMargin !== null && i.price ? unitMargin / i.price * 100 : null;
  const breakEvenQty = unitMargin !== null && unitMargin > 0 ? Math.ceil(sunk / unitMargin) : null;
  const remainingQty = breakEvenQty === null ? null : Math.max(0, breakEvenQty - i.sold);
  const daysFor = (perDay) => remainingQty === null ? null : remainingQty === 0 ? 0 : perDay !== null && perDay > 0 ? Math.ceil(remainingQty / perDay) : null;
  const scenarios = [
    { label: "Bi quan (30 ng\xE0y g\u1EA7n nh\u1EA5t)", perDay: i.perDay.d30, days: daysFor(i.perDay.d30) },
    { label: "C\u01A1 s\u1EDF (14 ng\xE0y g\u1EA7n nh\u1EA5t)", perDay: i.perDay.d14, days: daysFor(i.perDay.d14) },
    { label: "L\u1EA1c quan (7 ng\xE0y g\u1EA7n nh\u1EA5t)", perDay: i.perDay.d7, days: daysFor(i.perDay.d7) }
  ];
  const base = i.perDay.d14;
  const profitAt = (n) => unitMargin !== null && base !== null ? Math.round((i.sold + base * n) * unitMargin - sunk) : null;
  const demand = base !== null ? base * i.leadDays : null;
  const safety = base !== null ? base * r.safetyDays : null;
  const need = demand !== null && safety !== null ? demand + safety - (i.onHand ?? 0) - i.incoming : null;
  const suggested = need === null ? null : Math.max(0, ceilTo(Math.max(0, need), Math.max(1, i.minOrderQty)));
  const capital = suggested !== null && i.unitCost !== null ? suggested * i.unitCost : null;
  const returnPct = i.soldGross > 0 ? i.returned / i.soldGross * 100 : null;
  const enough = (i.daysSinceLaunch ?? 0) >= r.minDataDays && i.soldGross >= r.minDataQty;
  const bestDays = scenarios[1].days ?? scenarios[0].days;
  const checks = [
    { key: "win", label: "\u0110\xE3 \u0111\u1EA1t Win theo ti\xEAu chu\u1EA9n h\u1ECDp", ok: i.winMet, detail: i.winMet ? "H\u1EC7 th\u1ED1ng \u0111\xE1nh gi\xE1 Win / Win Traffic" : "Ch\u01B0a \u0111\u1EA1t Win" },
    {
      key: "margin",
      label: `Bi\xEAn l\u1EE3i nhu\u1EADn \u2265 ${r.minMarginPct}%`,
      ok: marginPct === null ? null : marginPct >= r.minMarginPct,
      detail: marginPct === null ? "Thi\u1EBFu gi\xE1 b\xE1n / gi\xE1 v\u1ED1n" : `${marginPct.toFixed(1)}% (\u0111\xE3 tr\u1EEB chi ph\xED v\u1EADn h\xE0nh ${i.opsCost !== null ? `${Math.round(i.opsCost).toLocaleString("vi-VN")}\u0111 / sp` : `${r.opsRatePct}%`})`
    },
    {
      key: "breakeven",
      label: `Ho\xE0 v\u1ED1n trong \u2264 ${r.maxBreakEvenDays} ng\xE0y`,
      ok: remainingQty === 0 ? true : bestDays === null ? null : bestDays <= r.maxBreakEvenDays,
      detail: remainingQty === 0 ? "\u0110\xE3 ho\xE0 v\u1ED1n" : bestDays === null ? "Ch\u01B0a t\xEDnh \u0111\u01B0\u1EE3c (thi\u1EBFu t\u1ED1c \u0111\u1ED9 b\xE1n ho\u1EB7c l\xE3i g\u1ED9p \u2264 0)" : `${bestDays} ng\xE0y theo k\u1ECBch b\u1EA3n c\u01A1 s\u1EDF`
    },
    { key: "returns", label: `T\u1EC9 l\u1EC7 ho\xE0n \u2264 ${r.maxReturnPct}%`, ok: returnPct === null ? null : returnPct <= r.maxReturnPct, detail: returnPct === null ? "Ch\u01B0a c\xF3 \u0111\u01A1n b\xE1n" : `${returnPct.toFixed(1)}%` },
    { key: "data", label: "\u0110\u1EE7 d\u1EEF li\u1EC7u \u0111\u1EC3 k\u1EBFt lu\u1EADn", ok: enough, detail: `${i.daysSinceLaunch ?? 0} ng\xE0y \xB7 ${i.soldGross} sp \u0111\xE3 b\xE1n (c\u1EA7n \u2265 ${r.minDataDays} ng\xE0y v\xE0 \u2265 ${r.minDataQty} sp)` }
  ];
  const get = (k) => checks.find((c) => c.key === k)?.ok;
  const hardFail = unitMargin !== null && unitMargin <= 0 || !i.winMet || get("breakeven") === false && get("margin") === false;
  const suggestion = hardFail ? "reject" : checks.every((c) => c.ok === true) ? "approve" : "conditional";
  return {
    sunk,
    unitMargin,
    marginPct,
    breakEvenQty,
    remainingQty,
    scenarios,
    profit: { d30: profitAt(30), d60: profitAt(60), d90: profitAt(90) },
    order: { demand, safety, suggested, capital },
    returnPct,
    checks,
    suggestion,
    missing
  };
}

// src/lib/commercial-eval.ts
init_vn_date();
var COMMERCIAL_RULES_KEY = "commercial_rules";
var DAY8 = 864e5;
var vnDay5 = (d) => VN_DAY_FMT.format(d);
var dayDiff2 = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY8);
var addDays5 = (d, n) => new Date(Date.parse(d) + n * DAY8).toISOString().slice(0, 10);
var num2 = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
function mergeCommercialRules(saved) {
  const s = saved ?? {}, d = DEFAULT_COMMERCIAL_RULES;
  return {
    opsRatePct: Math.min(100, num2(s.opsRatePct, d.opsRatePct)),
    minMarginPct: Math.min(100, num2(s.minMarginPct, d.minMarginPct)),
    maxBreakEvenDays: num2(s.maxBreakEvenDays, d.maxBreakEvenDays, 1),
    maxReturnPct: Math.min(100, num2(s.maxReturnPct, d.maxReturnPct)),
    safetyDays: num2(s.safetyDays, d.safetyDays),
    defaultLeadDays: num2(s.defaultLeadDays, d.defaultLeadDays),
    minDataDays: num2(s.minDataDays, d.minDataDays),
    minDataQty: num2(s.minDataQty, d.minDataQty)
  };
}
async function loadCommercialRules() {
  const { data } = await sb.core().from("settings").select("value").eq("key", COMMERCIAL_RULES_KEY).maybeSingle();
  return mergeCommercialRules(data?.value);
}
async function evaluateCommercial(productId) {
  const { data: p } = await sb.rnd().from("products").select("*").eq("id", productId).maybeSingle();
  if (!p || !p.stage) return null;
  const [rules, options, links, { data: orders }, { data: ev }] = await Promise.all([
    loadCommercialRules(),
    getRndOptions(),
    loadCodeLinks(),
    sb.rnd().from("sample_orders").select("cost, cost_other, qty, status").eq("product_id", productId),
    p.code ? sb.rnd().from("evaluations").select("result, first_post_date").eq("code", p.code).maybeSingle() : { data: null }
  ]);
  const cancelled = flagged(options.order_status, "cancel");
  const sampleCost = (orders ?? []).filter((o2) => !cancelled.includes(o2.status)).reduce((t, o2) => t + orderCost(o2), 0);
  const mine = links.filter((l) => l.product_id === productId);
  const codes = new Set(mine.map((l) => l.sku_code.toUpperCase()));
  if (p.sapo_code) codes.add(String(p.sapo_code).toUpperCase());
  if (p.code && !isTestCode(p.code)) codes.add(String(p.code).toUpperCase());
  const salesCodes = [...codes];
  const firstPost = ev?.first_post_date ?? null;
  const launchDate = p.launch_date ?? (mine.length ? mine.map((l) => l.launch_date).sort()[0] : null) ?? (p.code && !isTestCode(p.code) ? firstPost : null);
  const today = vnDay5(/* @__PURE__ */ new Date());
  let sales = [];
  let onHand = null;
  if (launchDate && salesCodes.length) {
    sales = await loadDailySales({ codes: salesCodes, from: launchDate, to: today });
  }
  if (salesCodes.length) {
    const { data: st, error } = await sb.sales().from("inventory_stock").select("stock").in("code", salesCodes);
    if (!error && st?.length) onHand = st.reduce((t, r) => t + Number(r.stock ?? 0), 0);
  }
  const sum = (rows, k) => rows.reduce((t, r) => t + Number(r[k] ?? 0), 0);
  const soldGross = sum(sales, "qty_sold"), returned = sum(sales, "qty_returned"), sold = soldGross - returned;
  const daysSinceLaunch = launchDate ? Math.max(0, dayDiff2(launchDate, today) + 1) : null;
  const perDay = (n) => {
    if (!daysSinceLaunch) return null;
    const eff = Math.min(n, daysSinceLaunch), from = addDays5(today, -(eff - 1));
    return sum(sales.filter((r) => r.date >= from), "qty_sold") / eff - sum(sales.filter((r) => r.date >= from), "qty_returned") / eff;
  };
  const fileRows = sales.filter((r) => r.fromFile), syncRows = sales.filter((r) => !r.fromFile);
  const fileQty = sum(fileRows, "qty_sold") - sum(fileRows, "qty_returned"), syncQty = sum(syncRows, "qty_sold") - sum(syncRows, "qty_returned");
  const realPrice = fileQty >= 5 && sum(fileRows, "revenue") > 0 ? sum(fileRows, "revenue") / fileQty : syncQty >= 5 && sum(syncRows, "revenue") > 0 ? (sum(syncRows, "revenue") - sum(syncRows, "returned_value")) / syncQty : null;
  const expPrice = Number(p.expected_price) > 0 ? Number(p.expected_price) : null;
  const realCost = syncQty >= 5 && sum(syncRows, "cost") > 0 ? (sum(syncRows, "cost") - sum(syncRows, "returned_cost")) / syncQty : null;
  const expCost = Number(p.expected_cost) > 0 ? Number(p.expected_cost) : null;
  const input = {
    price: realPrice ?? expPrice,
    priceSource: realPrice !== null ? "th\u1EF1c t\u1EBF" : expPrice !== null ? "d\u1EF1 ki\u1EBFn" : null,
    unitCost: expCost ?? realCost,
    costSource: expCost !== null ? "d\u1EF1 ki\u1EBFn" : realCost !== null ? "th\u1EF1c t\u1EBF" : null,
    sampleCost,
    adsCost: Number(p.ads_cost ?? 0),
    videoCost: Number(p.video_cost ?? 0),
    opsCost: p.ops_cost === null || p.ops_cost === void 0 ? null : Number(p.ops_cost),
    launchDate,
    daysSinceLaunch,
    sold,
    soldGross,
    returned,
    perDay: { d7: perDay(7), d14: perDay(14), d30: perDay(30) },
    onHand,
    incoming: 0,
    leadDays: Number(p.lead_days ?? rules.defaultLeadDays),
    minOrderQty: Number(p.min_order_qty ?? 1),
    winMet: ["win", "win_traffic", "win_sp"].includes(ev?.result ?? "")
  };
  return { input, result: evaluateCommercialMath(input, rules), rules, salesCodes, evaluatedAt: (/* @__PURE__ */ new Date()).toISOString() };
}

// src/lib/rnd-detail-page.ts
init_data();

// src/lib/handoff.ts
init_server_only();
init_admin();
init_session_worker();
var SELECT = `*, product:products(code, name, line, category, material, stone, image_paths, team_id, stage),
  events:handoff_events(id, action, note, created_at, actor_id)`;
async function withNames(rows) {
  const names = await profileNames(rows.flatMap((h) => [h.created_by, h.assignee_id, ...h.events.map((e) => e.actor_id)]));
  const n = (id) => id && names.has(id) ? { full_name: names.get(id) } : null;
  const { data: teams } = await sb.core().from("teams").select("id, name");
  const teamName = new Map((teams ?? []).map((t) => [t.id, t.name]));
  return rows.map((h) => ({
    ...h,
    creator: n(h.created_by),
    assignee: n(h.assignee_id),
    team_id: h.team_id ?? null,
    deadline: h.deadline ?? null,
    // chưa chạy migration 033 → hai cột này không có
    teamName: h.team_id ? teamName.get(h.team_id) ?? null : null,
    events: h.events.map(({ actor_id, ...e }) => ({ ...e, actor: n(actor_id) }))
  }));
}
async function latestHandoff(productId) {
  const { data, error } = await sb.rnd().from("handoffs").select(SELECT).eq("product_id", productId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data ? (await withNames([data]))[0] : null;
}

// src/lib/rnd-detail-page.ts
init_pipeline();
init_pipeline_constants();

// src/lib/product-chat.ts
init_server_only();
init_session_worker();
init_admin();
var CHAT_PAGE = 40;
var CHAT_COLUMNS = "id, user_id, content, image_paths, recalled_at, created_at";
async function toMessages(rows) {
  const [names, urls] = await Promise.all([
    profileNames(rows.map((r) => r.user_id)),
    signImages(rows.filter((r) => !r.recalled_at).flatMap((r) => r.image_paths ?? []))
  ]);
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    author: names.get(r.user_id) ?? "Ng\u01B0\u1EDDi d\xF9ng",
    createdAt: r.created_at,
    recalled: !!r.recalled_at,
    content: r.recalled_at ? null : r.content,
    images: r.recalled_at ? [] : (r.image_paths ?? []).flatMap((p) => urls[p] ? [{ path: p, url: urls[p] }] : [])
  }));
}
async function loadProductMessages(productId, before) {
  let q = sb.rnd().from("product_messages").select(CHAT_COLUMNS).eq("product_id", productId).order("created_at", { ascending: false }).limit(CHAT_PAGE + 1);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  const rows = data ?? [];
  const hasMore = rows.length > CHAT_PAGE;
  return { messages: await toMessages(rows.slice(0, CHAT_PAGE).reverse()), hasMore };
}

// src/lib/rnd-detail-page.ts
init_session_worker();
init_admin();
init_tags();
function namesRecord(m) {
  return Object.fromEntries(m);
}
async function localRndDetailPage(user, sp) {
  const id = sp.id ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { notFound: true };
  const product = await getRndProduct(id);
  if (!product) return { notFound: true };
  const pi = product;
  const inPipeline = !!pi.stage;
  const tabParam = sp.tab || "";
  const [history, signed, suggestions, stats, catalog, sessions, goals, templates, accounts, videos] = await Promise.all([
    getRndHistory(id),
    signImages(product.image_paths),
    getFieldSuggestions(),
    getCardStats([pi]),
    getProductInfo(product.code ? [product.sapo_code ?? product.code] : []),
    listSessions(id),
    listGoals(),
    listTemplates(),
    getAccounts(),
    !tabParam || tabParam === "overview" ? getProductVideos(pi) : Promise.resolve([])
  ]);
  const [evaluation, handoff, { data: dec }] = await Promise.all([
    product.code ? getEvaluation(product.code) : null,
    latestHandoff(id),
    sb.rnd().from("current_decisions").select("result, suggested, note, decided_at, decided_by").eq("product_id", id).maybeSingle()
  ]);
  const d = dec;
  const { data: archived } = await sb.rnd().from("products").select("id, archived_code, created_at").eq("merged_into", id);
  const { data: oldDecs } = archived?.length ? await sb.rnd().from("decisions").select("id, result, note, decided_at, decided_by").in("product_id", archived.map((a) => a.id)).order("decided_at", { ascending: false }) : { data: [] };
  const myLinks = product.code && isTestCode(product.code) ? (await loadCodeLinks()).filter((l) => l.product_id === id) : null;
  const lifecycles = myLinks ? await Promise.all(myLinks.map(lifecycleOf)) : [];
  const editor = isRndEditor(user);
  const viewer = user.role === "media";
  const approver = canApprove(user, pi.team_id ?? null);
  const chatP = loadProductMessages(id).catch(() => null);
  const pipe = inPipeline ? await getPipelineDetail(id) : null;
  const [teams, options, designSigned] = inPipeline ? await Promise.all([
    getTeams(true),
    getRndOptions(),
    signImages(pipe.design?.image_paths ?? [])
  ]) : [[], null, {}];
  const names = await profileNames([
    d?.decided_by,
    ...(oldDecs ?? []).map((x) => x.decided_by),
    pi.approved_by,
    pi.created_by,
    pipe?.design?.assignee_id,
    ...(pipe?.media ?? []).map((m) => m.assignee_id),
    ...(pipe?.samples ?? []).map((s) => s.created_by)
  ]);
  const commercial = inPipeline && !viewer && (editor || canSeeProfit(user) || approver) && stageIndex(pi.stage) >= stageIndex("p4") ? await evaluateCommercial(id) : null;
  const chat = await chatP;
  const pickList = options ?? await getRndOptions();
  return {
    notFound: false,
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
    inPipeline
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localRndDashboardPage,
  localRndDetailPage,
  localRndKanbanPage,
  localRndMilestonePage,
  localRndNewPage,
  localRndSettingsPage,
  localRndStatsPage,
  localRndTestCodesPage,
  localRndWorkspacePage
});
//# sourceMappingURL=rnd-bundle.cjs.map
