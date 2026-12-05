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
async function fetchAllByKey(build, keyOf, fallback) {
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
    const lastKey = keyOf(rows[rows.length - 1]);
    let keep = rows.length;
    while (keep > 0 && keyOf(rows[keep - 1]) === lastKey) keep--;
    if (keep === 0) return fallback();
    for (let i = 0; i < keep; i++) out.push(rows[i]);
    after = keyOf(rows[keep - 1]);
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
  const norm2 = { ...q, codes: q.codes ? [...new Set(q.codes.map((c) => c.toUpperCase()))].sort() : void 0, channels: q.channels ? [...q.channels].sort() : void 0, pageIds: q.pageIds ? [...q.pageIds].sort() : void 0 };
  return salesCached(norm2, vnDay((/* @__PURE__ */ new Date()).toISOString()));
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
var DAY_MS2, CHANNELS, one, isDate, getAccounts, getPostsPageCached, getLatestSyncLogs;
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
    getAccounts = unstable_cache(async () => {
      const { data, error } = await sb.social().from("channels").select("id, name, platform, team_id").eq("is_active", true).order("created_at").order("id");
      if (error) throw error;
      return data.map((a, i) => ({ ...a, color: `var(--series-${i % 8 + 1})` }));
    }, ["accounts"], { tags: [TAG.channels], revalidate: 3600 });
    getPostsPageCached = unstable_cache(getPostsPage, ["posts-page", "v1"], { tags: [TAG.sync], revalidate: 21600 });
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
var init_tags = __esm({
  "src/lib/tags.ts"() {
    "use strict";
  }
});

// src/lib/roles.ts
var ROLE_LABELS, ROLES;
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
var PRODUCT_GROUPS, APPROVAL_FROM_LABEL, APPROVAL_TO_LABEL, GROUP_OPTS;
var init_pipeline_constants = __esm({
  "src/lib/pipeline-constants.ts"() {
    "use strict";
    init_vn_date();
    PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
    APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
    APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
    GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));
  }
});

// src/lib/pipeline.ts
async function getTeams(activeOnly = false) {
  const all = await allTeams();
  return activeOnly ? all.filter((t) => t.is_active) : all;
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
var DEFAULT_SPU_RULES, GROUPS, STATUS_FILTERS;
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
    GROUPS = ["Nh\u1EABn", "D\xE2y chuy\u1EC1n", "L\u1EAFc tay", "B\xF4ng tai", "Ki\u1EC1ng", "M\u1EB7t d\xE2y", "V\xF2ng tay", "Set", "Kh\xE1c"];
    STATUS_FILTERS = [
      { id: "all", label: "SPU Active", test: () => true },
      // phạm vi bảng đã chỉ gồm SPU Active (còn tồn hoặc có đơn trong 30 ngày)
      { id: "instock", label: "C\xF2n h\xE0ng", test: (f) => f.inStock },
      { id: "outstock", label: "H\u1EBFt h\xE0ng c\xF3 \u0111\u01A1n", test: (f) => !f.inStock },
      // phạm vi bảng chỉ gồm SPU Active → không còn tồn nghĩa là có đơn trong 30 ngày (số "hết hàng có đơn" ở thẻ S0 Dashboard; migration 095)
      { id: "hot", label: "B\xE1n ch\u1EA1y", test: (f) => f.hot },
      // còn hàng, SL bán 30 ngày từ mốc "bán thường" trở lên (không cần traffic); cùng cách tính ở thẻ S0 của dashboard
      { id: "normal", label: "B\xE1n th\u01B0\u1EDDng", test: (f) => f.normal },
      { id: "slow", label: "B\xE1n ch\u1EADm", test: (f) => f.slow },
      { id: "bad", label: "T\u1ED3n x\u1EA5u", test: (f) => f.bad },
      { id: "star", label: "Ng\xF4i sao", test: (f) => f.star },
      { id: "win", label: "Win \u0110\u01A1n h\xE0ng", test: (f) => f.win },
      { id: "wintraffic", label: "Win Traffic", test: (f) => f.winTraffic },
      { id: "novideo", label: "Ch\u01B0a c\xF3 video", test: (f) => !f.hasVideo },
      { id: "video", label: "\u0110\xE3 c\xF3 video", test: (f) => f.hasVideo }
    ];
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

// src/lib/spu-data.ts
async function loadSpuMeta() {
  await loadSpuRows();
  return cache.meta;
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
      age: Math.max(0, dayDiff(vnDay3(p.published_at), today)),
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
      const days = [];
      for (const g of groups) {
        lines += Number(g.lines);
        if (/hủy|huỷ/i.test(g.status ?? "")) continue;
        const n = Number(g.qty), team = teamOfLine(g.staff ?? null, g.tags ?? null);
        days.push(g.day);
        add(canon(spuOf(g.code)), n, team, g.day);
        qty += n;
        if (team) teamQty += n;
      }
      days.sort();
      return { map: out, byTeam, saleLines, source: "orders", lines, qty, teamQty, from: days[0] ?? null, to: days[days.length - 1] ?? null };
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
      const days = [];
      for (const r of rows) {
        if (/hủy|huỷ/i.test(r.status ?? "")) continue;
        const n = Number(r.qty ?? 0), team = teamOfLine(r.staff ?? null, r.tags ?? null);
        days.push(vnDay3(r.ordered_at));
        add(canon(spuOf(r.code)), n, team, vnDay3(r.ordered_at));
        qty += n;
        if (team) teamQty += n;
      }
      days.sort();
      return { map: out, byTeam, saleLines, source: "orders", lines: rows.length, qty, teamQty, from: days[0] ?? null, to: days[days.length - 1] ?? null };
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
var DAY4, vnDay3, dayDiff, addDays2, PLATFORM, ADS_TEAM, ADS_TAGS, isAdsTags, VIDEO_DAYS, cache, videoChunk, recentVideos, olderVideos, skuSummaryCached, IMG_BASE, ownImagesCached, ownNamesCached, excludedCached, isCraftName, receiptsCached, CATALOG_CHUNK, CATALOG_CHUNKS, catalogChunk, stockCached, orderGroupsCached;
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
    DAY4 = 864e5;
    vnDay3 = (iso) => VN_DAY_FMT.format(new Date(iso));
    dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY4);
    addDays2 = (d, n) => new Date(Date.parse(d) + n * DAY4).toISOString().slice(0, 10);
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

// src/lib/spu-query.ts
function queryLegacy(allRows, q) {
  const { days, endAge, group, words: words2, teams, rules: R, win } = q;
  const warehouses = [...new Set(allRows.flatMap((r) => Object.keys(r.stockBy)))].sort();
  const wh = warehouses.includes(q.wh) ? q.wh : "";
  const search = (r) => `${r.code} ${r.name}`.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const inFilter = (r) => (!group || r.group === group) && (!wh || (r.stockBy[wh] ?? 0) > 0) && (!words2.length || words2.every((w) => search(r).includes(w)));
  const base = allRows.filter(inFilter).map((r) => viewOf(r, { wh: wh || null, days, endAge, rules: R, win })).filter((v) => v.flags.active);
  const scope = teams.length ? allRows.filter(inFilter).map((r) => viewOf(r, { wh: wh || null, days, endAge, rules: R, teams, win, companyClass: true })).filter((v) => v.flags.active) : base;
  const hasTeamVideo = (v) => !teams.length || v.row.vids.some((x) => x.age >= endAge && x.age < endAge + days && !!x.team && teams.includes(x.team));
  const vidsOf = (v) => v.row.vids.filter((x) => x.age >= endAge && x.age < endAge + days && (!teams.length || !!x.team && teams.includes(x.team))).length;
  const periodTeams = (v) => [...new Set(v.row.vids.filter((x) => x.age >= endAge && x.age < endAge + days && !!x.team && (!teams.length || teams.includes(x.team))).map((x) => x.team))];
  const count = (f) => {
    const withVideo = base.filter((v) => f(v) && v.flags.hasVideo && hasTeamVideo(v));
    return { all: base.filter(f).length, video: withVideo.length, vids: withVideo.reduce((n, v) => n + vidsOf(v), 0) };
  };
  const cards = { active: count(() => true), instock: count((v) => v.flags.inStock), hot: count((v) => v.flags.hot), normal: count((v) => v.flags.normal), slow: count((v) => v.flags.slow), bad: count((v) => v.flags.bad) };
  const statusCounts = Object.fromEntries(STATUS_FILTERS.map((s) => [s.id, scope.filter((v) => s.test(v.flags)).length]));
  const test = STATUS_FILTERS.find((s) => s.id === q.status).test;
  const dirMul = q.dir === "asc" ? 1 : -1;
  const val = (v) => q.sort === "stock" ? v.stock : q.sort === "available" ? v.available : q.sort === "incoming" ? v.row.incoming : q.sort === "age" ? v.row.ageDays : q.sort === "sold" ? v.sold : q.sort === "videos" ? v.videos : q.sort === "teams" ? v.videos > 0 ? periodTeams(v).length : 0 : q.sort === "views3" ? v.views3 ?? null : v.views;
  const filtered = scope.filter((v) => test(v.flags)).sort((a, b) => {
    const x = val(a), y = val(b);
    if (x === null && y === null) return cmpStr(a.row.code, b.row.code);
    if (x === null) return 1;
    if (y === null) return -1;
    return (x - y) * dirMul || cmpStr(a.row.code, b.row.code);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / q.pageSize));
  const page = Math.min(q.page, pages);
  const sum = (f) => filtered.reduce((n, v) => n + (f(v) ?? 0), 0);
  const totals = {
    stock: sum((v) => v.stock),
    available: sum((v) => v.available),
    incoming: sum((v) => v.row.incoming),
    sold: sum((v) => v.sold),
    videos: sum((v) => v.videos),
    views: sum((v) => v.views),
    teams: new Set(filtered.flatMap(periodTeams)).size
  };
  return { wh, spus: allRows.length, warehouses, cards, statusCounts, total: filtered.length, page, pages, totals, rows: filtered.slice((page - 1) * q.pageSize, page * q.pageSize).map((v) => ({ ...v, row: { ...v.row, teams: periodTeams(v) } })) };
}
function rpcParams(q) {
  return {
    today: q.today,
    days: q.days,
    end_age: q.endAge,
    teams: q.teams,
    wh: q.wh,
    grp: q.group,
    words: q.words,
    slow_below: q.rules.sales.slowBelow,
    normal_below: q.rules.sales.normalBelow,
    status: q.status,
    sort: q.sort,
    dir: q.dir,
    page: q.page,
    page_size: q.pageSize,
    wt: [...q.win.wt],
    ord: [...q.win.order],
    market: marketForSql(q.market)
  };
}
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
async function querySql(q) {
  const { data, error } = await heavyRpc(() => sb.sales().rpc("spu_query", { p: rpcParams(q) }));
  if (error || !data) {
    if (error) console.error("spu_query l\u1ED7i:", error.message);
    return null;
  }
  const d = data;
  if (q.status === "outstock" && d.status_counts?.outstock === void 0) return null;
  if (!d.refreshed_at && d.total === 0 && d.warehouses.length === 0) return null;
  return {
    refreshedAt: d.refreshed_at,
    wh: d.wh,
    spus: d.spus,
    meta: { salesSource: d.meta?.sales_source ?? "none", salesLines: d.meta?.sales_lines ?? 0, salesQty: d.meta?.sales_qty ?? 0, salesFrom: d.meta?.sales_from ?? null, salesTo: d.meta?.sales_to ?? null, skus: d.meta?.skus ?? 0, teamQty: d.meta?.team_qty ?? 0 },
    warehouses: d.warehouses,
    cards: d.cards,
    statusCounts: d.status_counts,
    total: d.total,
    page: d.page,
    pages: d.pages,
    totals: d.totals,
    rows: d.rows.map((r) => viewFromSql(r, q)),
    marketApplied: !marketForSql(q.market) || d.market === marketForSql(q.market)
  };
}
async function querySpu(q) {
  if (spuReadMode() === "sql") {
    const r = await querySql(q);
    if (r) return { ...r, source: "sql" };
  }
  const [rows, meta] = await Promise.all([loadSpuRows(), loadSpuMeta()]);
  return { ...queryLegacy(rows, q), meta, source: "legacy", refreshedAt: null };
}
async function loadSpuVids(code, today, marketSel = "all") {
  const market = marketForSql(marketSel);
  const [accounts, teams, markets, { data }] = await Promise.all([
    getAccounts(),
    getTeams(),
    market ? loadChannelMarkets() : Promise.resolve({}),
    sb.social().from("posts").select("id, channel_id, published_at, views").in("kind", ["video", "reel"]).contains("product_codes", [code]).gte("published_at", `${new Date(Date.parse(today) - 400 * 864e5).toISOString().slice(0, 10)}T00:00:00+07:00`).order("published_at", { ascending: false }).limit(5e3)
  ]);
  const chan = new Map(accounts.map((a) => [a.id, a])), teamName = new Map(teams.map((t) => [t.id, t.name]));
  const vnDay5 = (iso) => VN_DAY_FMT.format(new Date(iso));
  const PLATFORM2 = { facebook: "FB", instagram: "IG", tiktok: "TT" };
  const out = [];
  for (const p of data ?? []) {
    const ch = chan.get(p.channel_id);
    if (!ch) continue;
    if (market && (markets[p.channel_id] ?? "vn") !== market) continue;
    out.push({
      id: String(p.id),
      channelId: p.channel_id,
      age: Math.max(0, Math.round((Date.parse(today) - Date.parse(vnDay5(p.published_at))) / 864e5)),
      views: Number(p.views ?? 0),
      platform: PLATFORM2[ch.platform] ?? "FB",
      channel: ch.name,
      team: ch.team_id ? teamName.get(ch.team_id) ?? null : null
    });
  }
  return out;
}
async function resolveOpenView(code, q, res) {
  let v = res.rows.find((x) => x.row.code === code) ?? null;
  if (!v) {
    const one3 = await querySpu({ ...q, words: [code.toLowerCase()], status: "all", page: 1, pageSize: 20 });
    v = one3.rows.find((x) => x.row.code === code) ?? null;
  }
  if (!v) return null;
  if (res.source === "sql") v = { ...v, row: { ...v.row, vids: await loadSpuVids(code, q.today, q.market ?? "all") } };
  const first = await loadFirstDays(v.row.vids.map((x) => x.id ?? ""), q.rules.win.traffic.days);
  return { ...v, row: { ...v.row, vids: v.row.vids.map((x) => ({ ...x, first3d: x.id ? first.get(x.id) : void 0 })) } };
}
var cmpStr, spuReadMode;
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
    cmpStr = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    spuReadMode = () => process.env.SPU_READ_MODE === "legacy" ? "legacy" : "sql";
  }
});

// src/lib/spu-winflags.ts
function computeWinFlags(posts, sales, rules, saleCode = (c) => c) {
  const first = /* @__PURE__ */ new Map();
  const byCode = /* @__PURE__ */ new Map();
  for (const p of posts) {
    const day = vnDay4(p.published_at);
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
  const today = a.today ?? vnDay4((/* @__PURE__ */ new Date()).toISOString());
  const norm2 = { today, pageIds: a.pageIds ? [...a.pageIds].sort() : null, salesPageIds: a.salesPageIds === void 0 ? void 0 : a.salesPageIds ? [...a.salesPageIds].sort() : null, channels: [...a.channels].sort(), rules: a.rules };
  let out;
  try {
    out = await rollingCached(norm2);
  } catch {
    out = await rollingFromDb(norm2);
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
var DAY5, addDays3, vnDay4, cached5, rollingCached, idsOf, union;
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
    DAY5 = 864e5;
    addDays3 = (d, n) => new Date(Date.parse(d) + n * DAY5).toISOString().slice(0, 10);
    vnDay4 = (iso) => VN_DAY_FMT.format(new Date(iso));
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

// packages/ncptsp-core/entries/spu.handlers.ts
var spu_handlers_exports = {};
__export(spu_handlers_exports, {
  localSpuPage: () => localSpuPage
});
module.exports = __toCommonJS(spu_handlers_exports);

// src/lib/spu-page.ts
init_server_only();
init_data();

// src/lib/data-freshness.ts
init_server_only();
init_admin();
init_vn_date();
var DAY3 = 864e5;
var vnDay2 = (iso) => VN_DAY_FMT.format(new Date(iso));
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
  const today = vnDay2((/* @__PURE__ */ new Date()).toISOString());
  const make = (key, v) => {
    const ageDays = v.at ? Math.round((Date.parse(today) - Date.parse(vnDay2(v.at))) / DAY3) : null;
    const s = SPEC[key];
    return { key, ...s, lastAt: v.at, coverTo: v.to, ageDays, status: ageDays === null ? "never" : ageDays >= s.warnAfterDays ? "warn" : "ok" };
  };
  return { stock: make("stock", stock), orders: make("orders", orders), receipts: make("receipts", receipts), images: make("images", images), videos: make("videos", videos), videoMessage: videos.message };
}

// src/lib/spu-page.ts
init_pipeline();
init_channel_market();
init_spu_rules();

// src/lib/spu-stats-history.ts
init_server_only();
init_admin();
init_data();
var DAYS = 30;
async function loadSpuStatsHistory() {
  const { data, error } = await sb.sales().from("spu_daily_stats").select("day, active, in_stock, hot, normal, slow, bad").order("day", { ascending: false }).limit(DAYS);
  if (error) return [];
  return (data ?? []).reverse().map((r) => ({ day: String(r.day), active: Number(r.active), inStock: Number(r.in_stock), hot: Number(r.hot), normal: Number(r.normal), slow: Number(r.slow), bad: Number(r.bad) }));
}

// src/lib/spu-page.ts
init_spu_query();
init_spu_tracking();
init_spu_winflags();

// src/app/(dash)/spu/drawer-filters.ts
var VIEW_FILTERS = [["all", "M\u1ECDi view"], ["1000", "\u2265 1K"], ["5000", "\u2265 5K"], ["10000", "\u2265 10K"], ["win", "Video Win"]];

// src/lib/spu-page.ts
var SPU_PAGE_SIZE = 50;
var SORT_KEYS = {
  stock: true,
  available: true,
  incoming: true,
  age: true,
  sold: true,
  videos: true,
  teams: true,
  views: true,
  views3: true
};
var one2 = (sp, k) => sp[k] ?? "";
var norm = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
async function localSpuPage(_user, sp) {
  const f = parseFilters(sp);
  const days = Math.max(1, daysBetween(f.from, f.to));
  const endAge = Math.max(0, daysBetween(f.to, todayVN()) - 1);
  const [teamList, rules, fresh, history] = await Promise.all([
    getTeams(true),
    loadSpuRules(),
    loadFreshness(),
    loadSpuStatsHistory()
  ]);
  const teamNames = teamList.filter((t) => f.teams.includes(t.id)).map((t) => t.name);
  const group = GROUPS.includes(one2(sp, "group")) ? one2(sp, "group") : "";
  const q = one2(sp, "q").trim();
  const status = STATUS_FILTERS.some((s) => s.id === one2(sp, "status")) ? one2(sp, "status") : "all";
  const dv = VIEW_FILTERS.some(([k]) => k === one2(sp, "dv")) ? one2(sp, "dv") : "all";
  const dt = one2(sp, "dt") || null;
  const spuOpen = one2(sp, "spu");
  const mode = ["views", "team"].includes(one2(sp, "mode")) ? one2(sp, "mode") : "new";
  const sort = one2(sp, "sort") in SORT_KEYS ? one2(sp, "sort") : "stock";
  const dir = one2(sp, "dir") === "asc" ? "asc" : "desc";
  const wantPage = Math.max(1, Math.floor(Number(one2(sp, "page"))) || 1);
  const words2 = norm(q).split(/\s+/).filter(Boolean);
  const teamIds = f.teams.filter((id) => teamList.some((t) => t.id === id));
  const market = parseMarket(one2(sp, "market"));
  const [accountsAll, markets] = await Promise.all([getAccounts(), loadChannelMarkets()]);
  const pageIds = teamIds.length ? accountsAll.filter((a) => a.team_id && teamIds.includes(a.team_id)).map((a) => a.id) : null;
  const winFlags = await loadRollingWinByMarket({
    pageIds,
    poolIds: accountsAll.map((a) => a.id),
    markets,
    market,
    channels: [],
    rules: rules.win
  });
  const query0 = {
    today: todayVN(),
    days,
    endAge,
    teams: teamNames,
    wh: one2(sp, "wh"),
    group,
    words: words2,
    status,
    sort,
    dir,
    page: wantPage,
    pageSize: SPU_PAGE_SIZE,
    market,
    rules,
    win: winFlags
  };
  const result = await querySpu(query0);
  const defaultTeam = teamNames.length === 1 ? teamNames[0] : null;
  const openView = spuOpen ? await resolveOpenView(spuOpen, query0, result) : null;
  return {
    filters: f,
    days,
    endAge,
    teamList,
    teamNames,
    rules,
    fresh,
    history,
    group,
    q,
    status,
    dv,
    dt,
    spuOpen,
    mode,
    sort,
    dir,
    market,
    result,
    openView,
    defaultTeam,
    winMeta: winFlags.meta
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localSpuPage
});
//# sourceMappingURL=spu-bundle.cjs.map
