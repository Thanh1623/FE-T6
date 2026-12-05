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

// packages/ncptsp-core/entries/tasks.handlers.ts
var tasks_handlers_exports = {};
__export(tasks_handlers_exports, {
  myQueue: () => myQueue,
  myQueueCount: () => myQueueCount
});
module.exports = __toCommonJS(tasks_handlers_exports);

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

// src/lib/tags.ts
var TEST_SHAPE = /^t(?:[1-9][0-9]{4,}|[a-z]{1,2}[0-9]+)$/;
var isTestCode = (code) => TEST_SHAPE.test(code.toLowerCase());
var isSystemTestCode = (code, createdBy) => !!createdBy && isTestCode(code);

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

// src/lib/code-links.ts
async function loadCodeLinks() {
  const { data, error } = await sb.rnd().from("product_code_links").select("id, product_id, test_code, sku_code, launch_date, note, created_at").order("created_at");
  if (error) return [];
  return data ?? [];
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

// src/lib/pipeline-constants.ts
var PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
var APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
var APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
var RESULT_TO = { win: "WIN", win_traffic: "WIN TRAFFIC", win_sp: "WIN SP", fail: "FAIL", testing: "\u0110ang test" };
var GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));

// src/lib/pipeline.ts
var allTeams = unstable_cache(async () => {
  const { data, error } = await sb.core().from("teams").select("id, name, is_active").order("name");
  if (error) throw error;
  return data;
}, ["teams"], { tags: [TAG.teams], revalidate: 3600 });
var getAllProfiles = unstable_cache(async () => {
  const { data, error } = await sb.core().from("profiles").select("id, full_name, role, is_active, team_id").order("full_name");
  if (error) throw error;
  return data;
}, ["profiles-basic", "v2"], { tags: [TAG.profiles], revalidate: 3600 });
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
async function myQueueCount(u) {
  try {
    return (await myQueue(u)).reduce((n, g) => n + (g.passive ? 0 : g.items.length), 0);
  } catch {
    return 0;
  }
}
var rndOptionsRaw = unstable_cache(async () => {
  const { data } = await sb.core().from("settings").select("value").eq("key", "rnd_options").maybeSingle();
  return data?.value ?? {};
}, ["rnd-options"], { tags: [TAG.rndOptions], revalidate: 3600 });
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  myQueue,
  myQueueCount
});
//# sourceMappingURL=tasks-bundle.cjs.map
