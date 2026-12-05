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

// packages/ncptsp-core/entries/sample-push.handlers.ts
var sample_push_handlers_exports = {};
__export(sample_push_handlers_exports, {
  localSamplePushOverviewPage: () => localSamplePushOverviewPage,
  localSamplePushPage: () => localSamplePushPage
});
module.exports = __toCommonJS(sample_push_handlers_exports);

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

// packages/ncptsp-core/shim/session-worker.ts
var mutUserAls = new import_node_async_hooks.AsyncLocalStorage();
var inTeam = (u, teamId) => !!teamId && (teamId === u.team_id || teamId === u.team2_id);
async function profileNames(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return /* @__PURE__ */ new Map();
  const { data } = await sb.core().from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name]));
}

// src/lib/handoff.ts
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
async function listHandoffs() {
  const { data, error } = await sb.rnd().from("handoffs").select(SELECT).order("created_at", { ascending: false });
  if (error) throw error;
  return withNames(data);
}
var canAssignHandoff = (u, productTeamId) => u.role === "admin" || u.role === "rnd" && (!productTeamId || inTeam(u, productTeamId));
var canWorkHandoff = (u, teamId) => u.role === "rnd" && inTeam(u, teamId);
var canSeeHandoff = (u, h) => u.role === "admin" || !u.team_id || inTeam(u, h.team_id) || inTeam(u, h.product?.team_id ?? null);

// src/lib/media.ts
var import_cloudinary = require("cloudinary");

// src/lib/rnd-constants.ts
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

// src/lib/pipeline-constants.ts
var STAGE_LABELS = {
  p0: "P0 \xB7 S\u01B0u t\u1EA7m",
  p1: "P1 \xB7 \u0110\xE3 duy\u1EC7t",
  p2: "P2 \xB7 S\u1EA3n xu\u1EA5t m\u1EABu",
  p3: "P3 \xB7 Ho\xE0n th\xE0nh m\u1EABu",
  p4: "P4 \xB7 \u0110\u0103ng video",
  p5: "P5 \xB7 Win",
  p6: "P6 \xB7 Th\u01B0\u01A1ng m\u1EA1i ho\xE1"
};
var PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
var APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
var APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
var GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));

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
var num = (v, d, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min ? v : d;
function salesRules(v) {
  const d = DEFAULT_SPU_RULES.sales;
  const slowBelow = Math.max(1, Math.round(num(v?.slowBelow, d.slowBelow)));
  const normalBelow = Math.round(num(v?.normalBelow, d.normalBelow));
  return normalBelow > slowBelow ? { slowBelow, normalBelow } : d;
}
function winRules(v) {
  const d = DEFAULT_SPU_RULES.win;
  const t = v?.traffic ?? {}, o = v?.order ?? {};
  const int = (x, def, min, max = 1e9) => Math.min(max, Math.max(min, Math.round(num(x, def, min))));
  return {
    traffic: { days: int(t?.days, d.traffic.days, 1, 30), views: int(t?.views, d.traffic.views, 1), comments: int(t?.comments, d.traffic.comments, 0) },
    order: { days: int(o?.days, d.order.days, 1, 30), qty: int(o?.qty, d.order.qty, 1) }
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

// src/lib/rnd.ts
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
var sharedThumb = unstable_cache(async (path) => {
  const { data } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrl(path, SIGN_TTL, { transform: THUMB });
  return data?.signedUrl ?? null;
}, ["rnd-thumb-v1"], { revalidate: REUSE_MS / 1e3 });
async function loadTrafficKpi() {
  return loadVideoWinRules();
}
function gradeVideo(raw, kpi) {
  const m = buildMetrics({ ...raw, qty_net: 0, posts: 1, videos: 1 });
  const checks = kpi.rules.length ? checkRules(kpi.rules, m) : [];
  const fmt = (v, metric) => v === null ? "\u2014" : KPI_METRICS[metric].unit === "%" ? `${v.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%` : Math.round(v).toLocaleString("vi-VN");
  return {
    trafficPass: kpi.rules.length ? rulesPass(checks, kpi.match) : null,
    kpiProgress: checks.length ? Math.round(100 * (kpi.match === "all" ? Math.min(...checks.map((c) => c.progress)) : Math.max(...checks.map((c) => c.progress)))) : null,
    kpiLines: checks.map((c) => `${c.pass ? "\u2713" : "\u25CB"} ${KPI_METRICS[c.metric].label} ${fmt(c.actual, c.metric)} / ${c.op === "<=" ? "\u2264" : ""}${fmt(c.target, c.metric)}`)
  };
}

// src/lib/sample-push-page.ts
var TABS = ["unassigned", "pending", "received", "developing", "done", "returned"];
var tabOf = (h) => h.status === "pending" && !h.team_id ? "unassigned" : h.status;
async function localSamplePushPage(user, sp) {
  const current = TABS.includes(sp.tab) ? sp.tab : "pending";
  const all = (await listHandoffs()).filter((h) => canSeeHandoff(user, h));
  const list = all.filter((h) => tabOf(h) === current);
  const images = await signImages(list.map((h) => h.product?.image_paths[0]).filter(Boolean));
  const [{ data: teamsRaw }, { data: chRaw }] = await Promise.all([
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name"),
    sb.social().from("channels").select("id, name, team_id").eq("is_active", true)
  ]);
  const teams = teamsRaw ?? [];
  const chName = Object.fromEntries((chRaw ?? []).map((c) => [c.id, c.name]));
  const chTeam = Object.fromEntries((chRaw ?? []).map((c) => [c.id, c.team_id]));
  const codes = [...new Set(list.filter((h) => h.status === "developing" || h.status === "done").map((h) => h.product?.code).filter(Boolean))];
  const videosOf = {};
  if (codes.length) {
    const { data: posts } = await sb.social().from("posts").select("id, channel_id, published_at, kind, product_codes, permalink_url, thumbnail_url, views, message").overlaps("product_codes", codes).in("kind", ["video", "reel"]).order("published_at", { ascending: false });
    for (const h of list) {
      if (h.status !== "developing" && h.status !== "done" || !h.product?.code) continue;
      videosOf[h.id] = (posts ?? []).filter((p) => p.product_codes.includes(h.product.code) && !!h.team_id && chTeam[p.channel_id] === h.team_id && p.published_at >= h.created_at);
    }
  }
  const canCreate = user.role === "admin" || user.role === "rnd";
  const open = new Set(all.filter((h) => h.status !== "returned").map((h) => h.product_id));
  let products = [];
  if (canCreate) {
    const { data } = await sb.rnd().from("products").select("id, st_code, code, name, stage, team_id").in("stage", ["p3", "p4", "p5", "p6"]).is("killed_at", null).order("created_at", { ascending: false });
    products = (data ?? []).filter((p) => !open.has(p.id) && canAssignHandoff(user, p.team_id ?? null)).map((p) => ({
      id: p.id,
      teamId: p.team_id ?? null,
      label: `${p.st_code ?? p.code ?? "\u2014"} \xB7 ${p.name} \xB7 ${STAGE_LABELS[p.stage]?.slice(0, 2) ?? ""}`
    }));
  }
  return {
    current,
    all,
    list,
    images,
    teams,
    chName,
    videosOf,
    products,
    canCreate,
    isAdmin: user.role === "admin",
    today: todayVN(),
    tabCounts: Object.fromEntries(TABS.map((t) => [t, all.filter((h) => tabOf(h) === t).length])),
    flags: Object.fromEntries(list.map((h) => [h.id, {
      canAssign: canAssignHandoff(user, h.product?.team_id ?? null),
      canWork: canWorkHandoff(user, h.team_id)
    }]))
  };
}

// src/lib/handoff-overview.ts
var vnDay2 = (iso) => VN_DAY_FMT.format(new Date(iso));
function buildTeamRows(samples, teams, channels) {
  const chByTeam = /* @__PURE__ */ new Map();
  for (const c of channels) if (c.teamId) chByTeam.set(c.teamId, [...chByTeam.get(c.teamId) ?? [], c]);
  const live = (a) => a.status !== "returned";
  const rows = [];
  for (const t of teams) {
    const mine = samples.flatMap((s) => s.assignments).filter((a) => a.team?.id === t.id);
    if (!mine.length) continue;
    const byStatus = { pending: 0, received: 0, developing: 0, done: 0, returned: 0, unassigned: 0 };
    for (const a of mine) byStatus[a.status] += 1;
    const ch = chByTeam.get(t.id) ?? [];
    const posted = new Set(mine.filter(live).flatMap((a) => a.posted.map((c) => c.id)));
    rows.push({
      team: t,
      samples: new Set(mine.map((a) => a.productId)).size,
      byStatus,
      videos: mine.reduce((n, a) => n + a.videos.length, 0),
      winVideos: mine.reduce((n, a) => n + a.winCount, 0),
      views: mine.reduce((n, a) => n + a.views, 0),
      sold: mine.reduce((n, a) => n + a.sold, 0),
      channels: ch.length,
      channelsPosted: posted.size
    });
  }
  return rows.sort((a, b) => b.sold - a.sold || b.videos - a.videos);
}
function buildChannelRows(samples, teamRows, teams, channels) {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const assignedTeams = new Set(teamRows.map((r) => r.team.id));
  const assignments = samples.flatMap((s) => s.assignments);
  return channels.filter((c) => c.teamId && assignedTeams.has(c.teamId)).map((c) => {
    const vids = assignments.flatMap((a) => a.videos.filter((v) => v.channelId === c.id).map((v) => ({ v, productId: a.productId })));
    const sold = assignments.filter((a) => a.team?.id === c.teamId).reduce((n, a) => n + (a.soldByChannel[c.id] ?? 0), 0);
    return {
      channel: c,
      teamName: c.teamId ? teamById.get(c.teamId)?.name ?? null : null,
      samples: new Set(vids.map((x) => x.productId)).size,
      videos: vids.length,
      winVideos: vids.filter((x) => x.v.win).length,
      views: vids.reduce((t, x) => t + x.v.views, 0),
      sold
    };
  }).sort((a, b) => b.videos - a.videos || a.channel.name.localeCompare(b.channel.name));
}
async function handoffOverview() {
  const handoffs = await listHandoffs();
  const [{ data: teamsRaw }, { data: chRaw }, kpi] = await Promise.all([
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name"),
    sb.social().from("channels").select("id, name, platform, team_id").eq("is_active", true).order("name"),
    loadTrafficKpi()
  ]);
  const teams = teamsRaw ?? [];
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const channels = (chRaw ?? []).map((c) => ({ id: c.id, name: c.name, platform: c.platform, teamId: c.team_id }));
  const chByTeam = /* @__PURE__ */ new Map();
  for (const c of channels) if (c.teamId) chByTeam.set(c.teamId, [...chByTeam.get(c.teamId) ?? [], c]);
  const codes = [...new Set(handoffs.map((h) => h.product?.code).filter(Boolean))];
  const { data: prods } = codes.length ? await sb.rnd().from("products").select("id, code, sapo_code, team_id").in("code", codes) : { data: [] };
  const prodByCode = new Map((prods ?? []).map((p) => [p.code, p]));
  const posts = codes.length ? await fetchAll((a, b) => sb.social().from("posts").select("id, channel_id, published_at, product_codes, permalink_url, thumbnail_url, message, views, viewers, reactions, clicks").overlaps("product_codes", codes).in("kind", ["video", "reel"]).order("published_at", { ascending: false }).order("id").range(a, b)) : [];
  const salesCodes = [...new Set([...prodByCode.values()].map((p) => (p.sapo_code ?? p.code).toUpperCase()))];
  const minDate = handoffs.length ? vnDay2(handoffs.map((h) => h.created_at).sort()[0]) : null;
  const sales = salesCodes.length && minDate ? await loadDailySales({ codes: salesCodes, from: minDate }) : [];
  const samplesMap = /* @__PURE__ */ new Map();
  for (const h of handoffs) {
    const code = h.product?.code;
    if (!code) continue;
    const prod = prodByCode.get(code);
    const team = h.team_id ? teamById.get(h.team_id) ?? (h.teamName ? { id: h.team_id, name: h.teamName } : null) : null;
    const teamCh = h.team_id ? chByTeam.get(h.team_id) ?? [] : [];
    const chIds = new Set(teamCh.map((c) => c.id));
    const videos = posts.filter((p) => p.product_codes.includes(code) && chIds.has(p.channel_id) && p.published_at >= h.created_at).map((p) => {
      const g = gradeVideo({ views: Number(p.views), viewers: Number(p.viewers), reactions: Number(p.reactions), clicks: Number(p.clicks) }, kpi);
      return {
        id: p.id,
        channelId: p.channel_id,
        publishedAt: p.published_at,
        url: p.permalink_url,
        thumb: p.thumbnail_url,
        message: p.message,
        views: Number(p.views),
        win: g.trafficPass,
        progress: g.kpiProgress,
        kpiLines: g.kpiLines
      };
    });
    const postedIds = new Set(videos.map((v) => v.channelId));
    const sapo = (prod?.sapo_code ?? code).toUpperCase(), since = vnDay2(h.created_at);
    const sold = h.team_id ? sales.filter((r) => r.code === sapo && r.date >= since && chIds.has(r.page_id)).reduce((t, r) => t + Number(r.qty_sold) - Number(r.qty_returned), 0) : 0;
    const soldByChannel = {};
    if (h.team_id) for (const c of teamCh) soldByChannel[c.id] = sales.filter((r) => r.code === sapo && r.date >= since && r.page_id === c.id).reduce((t, r) => t + Number(r.qty_sold) - Number(r.qty_returned), 0);
    const a = {
      handoffId: h.id,
      productId: h.product_id,
      team,
      status: h.status,
      deadline: h.deadline,
      createdAt: h.created_at,
      receivedAt: h.received_at,
      doneAt: h.done_at,
      note: h.rnd_note,
      teamNote: h.saobien_note,
      videos,
      posted: teamCh.filter((c) => postedIds.has(c.id)),
      notPosted: teamCh.filter((c) => !postedIds.has(c.id)),
      sold,
      soldByChannel,
      views: videos.reduce((t, v) => t + v.views, 0),
      winCount: videos.filter((v) => v.win).length
    };
    const s = samplesMap.get(h.product_id) ?? { productId: h.product_id, code, name: h.product?.name ?? code, ownTeam: h.product?.team_id ? teamById.get(h.product.team_id) ?? null : null, result: h.result, assignments: [] };
    s.assignments.push(a);
    samplesMap.set(h.product_id, s);
  }
  const samples = [...samplesMap.values()].sort((a, b) => b.assignments.length - a.assignments.length || a.code.localeCompare(b.code));
  const teamRows = buildTeamRows(samples, teams, channels);
  const channelRows = buildChannelRows(samples, teamRows, teams, channels);
  const all = samples.flatMap((s) => s.assignments);
  return {
    samples,
    teams,
    channels,
    teamRows,
    channelRows,
    totals: {
      samples: samples.length,
      assignments: all.filter((a) => a.team).length,
      teams: teamRows.length,
      teamsPosted: teamRows.filter((r) => r.videos > 0).length,
      channelsPosted: channelRows.filter((r) => r.videos > 0).length,
      channelsTotal: channelRows.length,
      videos: all.reduce((n, a) => n + a.videos.length, 0),
      winVideos: all.reduce((n, a) => n + a.winCount, 0),
      sold: all.reduce((n, a) => n + a.sold, 0)
    }
  };
}
var getHandoffOverview = unstable_cache(handoffOverview, ["handoff-overview-v2"], { tags: [TAG.handoffs, TAG.channels, TAG.teams], revalidate: 60 });

// src/lib/sample-push-overview-page.ts
async function localSamplePushOverviewPage(_user, sp) {
  const ch = sp.ch ?? "";
  const channelFilter = ch === "posted" || ch === "none" ? ch : "all";
  const data = await getHandoffOverview();
  return {
    data,
    product: sp.product || null,
    channelFilter,
    q: sp.q ?? "",
    teamSort: sp.ts || null,
    channelSort: sp.cs || null
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  localSamplePushOverviewPage,
  localSamplePushPage
});
//# sourceMappingURL=sample-push-bundle.cjs.map
