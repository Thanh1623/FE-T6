"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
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
async function retryOnBusy(run, opt) {
  try {
    return await run();
  } catch (e) {
    if (!isBusyError(e) || !opt.canRetry()) throw e;
    await opt.onRetry?.(e);
    await new Promise((r) => setTimeout(r, opt.waitMs));
    return run();
  }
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
  let after2 = null;
  for (; ; ) {
    const cur = after2;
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
    after2 = keyOf2(rows[keep - 1]);
  }
}
var PAGE_SIZE, PARALLEL, isTimeout, isBusyError, PAGE;
var init_paging = __esm({
  "src/lib/paging.ts"() {
    "use strict";
    PAGE_SIZE = 1e3;
    PARALLEL = 6;
    isTimeout = (e) => !!e && typeof e === "object" && (e.code === "57014" || /statement timeout/i.test(String(e.message ?? "")));
    isBusyError = (e) => isTimeout(e) || /statement timeout|fetch failed|ECONNRESET|ETIMEDOUT|\b50[234]\b|upstream|connection (reset|terminated|closed)/i.test(String(e?.message ?? e ?? ""));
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
async function requireActionUser(roles) {
  const user = mutUserAls.getStore();
  if (!user) throw new Error("Ch\u01B0a \u0111\u0103ng nh\u1EADp");
  if (roles && !roles.includes(user.role)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n th\u1EF1c hi\u1EC7n thao t\xE1c n\xE0y");
  return user;
}
async function profileNames(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return /* @__PURE__ */ new Map();
  const { data } = await sb.core().from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name]));
}
var import_node_async_hooks, mutUserAls, inTeam, canApprove, isRndEditor;
var init_session_worker = __esm({
  "packages/ncptsp-core/shim/session-worker.ts"() {
    "use strict";
    import_node_async_hooks = require("node:async_hooks");
    init_admin();
    init_roles();
    mutUserAls = new import_node_async_hooks.AsyncLocalStorage();
    inTeam = (u, teamId) => !!teamId && (teamId === u.team_id || teamId === u.team2_id);
    canApprove = (u, productTeamId) => u.role === "admin" || u.is_team_lead && (!productTeamId || inTeam(u, productTeamId));
    isRndEditor = (u) => u.role === "admin" || u.role === "rnd";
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
    const text2 = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text2));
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
    const text2 = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text2));
  }
  return res.json();
}
async function nestPublicGet(path) {
  const base = nestApiUrl();
  if (!base) throw new Error("Thi\u1EBFu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`);
  if (!res.ok) {
    const text2 = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text2));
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
    const text2 = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text2));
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

// packages/ncptsp-core/shim/next-cache.ts
function unstable_cache(fn, keyParts, opts) {
  const revalidate = typeof opts === "object" && opts && "revalidate" in opts ? Number(opts.revalidate) || 60 : 60;
  const prefix = keyParts?.join("\0") || `fn:${fn.name || "anon"}`;
  return (async (...args) => {
    const now4 = Date.now();
    const key2 = `${prefix}\0${argKey(args)}`;
    const hit = slots.get(key2);
    if (hit && now4 < hit.exp) return hit.p;
    const p = Promise.resolve(fn(...args)).catch((e) => {
      slots.delete(key2);
      throw e;
    });
    slots.set(key2, { exp: now4 + revalidate * 1e3, p });
    if (slots.size > 400) {
      for (const [k, v] of slots) {
        if (now4 >= v.exp) slots.delete(k);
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
function revalidatePath(_path, _type) {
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
var cache_tags_exports = {};
__export(cache_tags_exports, {
  TAG: () => TAG,
  bust: () => bust,
  bustSoft: () => bustSoft
});
function bustSoft(...tags) {
  for (const t of tags) {
    try {
      revalidateTag(t, "max");
    } catch {
    }
  }
}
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
function monthRanges(months) {
  return [...new Set(months.map((m) => m.slice(0, 7) + "-01"))].sort().map((m) => {
    const d = /* @__PURE__ */ new Date(`${m}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + 1);
    return [m, d.toISOString().slice(0, 10)];
  });
}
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
  const read5 = (part, cols) => fetchAll((x, y) => {
    let sel = sb.sales().from("imported_order_lines").select(cols).gt("price", 0).gte("ordered_at", `${from}T00:00:00+07:00`).lte("ordered_at", `${to}T23:59:59+07:00`);
    if (part) sel = sel.in("code", part);
    return sel.order("order_id").order("sku").range(x, y);
  });
  const parts = codes ? chunks(codes, 100) : [null], out = [];
  for (let i = 0; i < parts.length; i += JOB_POOL) {
    await Promise.all(parts.slice(i, i + JOB_POOL).map(async (part) => {
      const rows = await read5(part, "code, ordered_at, qty, price, status, source, tags").catch((e) => {
        if (!/\btags\b.*does not exist/i.test(String(e?.message ?? ""))) throw e;
        return read5(part, "code, ordered_at, qty, price, status, source");
      });
      for (const l of rows) out.push({ code: l.code, date: vnDay(l.ordered_at), source: l.source, tags: l.tags ?? null, status: l.status, qty: Number(l.qty ?? 0), revenue: Number(l.price ?? 0) * Number(l.qty ?? 0) });
    }));
  }
  return out;
}
async function loadDailySales(q) {
  if (q.fresh) return loadDailySalesDb(q);
  const norm5 = { ...q, codes: q.codes ? [...new Set(q.codes.map((c) => c.toUpperCase()))].sort() : void 0, channels: q.channels ? [...q.channels].sort() : void 0, pageIds: q.pageIds ? [...q.pageIds].sort() : void 0 };
  return salesCached(norm5, vnDay((/* @__PURE__ */ new Date()).toISOString()));
}
async function loadDailySalesDb(q) {
  const today2 = vnDay((/* @__PURE__ */ new Date()).toISOString());
  const to = q.to && q.to < today2 ? q.to : today2;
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
        const read5 = (cols) => fetchAll((x, y) => {
          let sel = sb.sales().from("daily_sales").select(cols).gte("date", a).lte("date", b);
          if (part) sel = sel.in("code", part);
          return sel.order("date").order("code").range(x, y);
        });
        const rows = await read5("code, date, page_id, channel, qty_sold, qty_returned, revenue, returned_value, cost, returned_cost").catch(() => read5("code, date, page_id, channel, qty_sold, qty_returned"));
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
var DAY2, JOB_POOL, vnDay, addDays, CHANNEL_OF_SOURCE, channelOfSource, winCache, invalidateImportWindow, chunks, SPAN_DAYS, salesCached;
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
    invalidateImportWindow = () => {
      winCache = null;
    };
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

// src/lib/tags.ts
function parseTestCode(code) {
  const c = code.toUpperCase();
  let m = c.match(/^T([1-9])(\d{4,})$/);
  if (m) return { cat: m[1], num: parseInt(m[2], 10), legacy: false };
  m = c.match(/^T([A-Z]{1,2})(\d+)$/);
  if (m) return { cat: LEGACY_LETTER[m[1]] ?? m[1], num: parseInt(m[2], 10), legacy: true };
  return null;
}
function testCodeProductName(code) {
  const p = parseTestCode(code);
  if (!p) return null;
  const cat = TEST_CATEGORY_NAMES[p.cat] ?? `M\u1EABu test ${p.cat}`;
  return `${cat} ${code.toUpperCase()} (#${p.num})`;
}
function parseTags(tags, known, rules = DEFAULT_RULES) {
  const staff = new RegExp(rules.staff_pattern, "i"), line = new RegExp(rules.line_pattern, "i");
  const out = { product_codes: [], unknown_codes: [], content_line: null, concept: null, staff_code: null };
  for (const raw of tags) {
    const t = raw.toLowerCase();
    if (staff.test(t)) {
      out.staff_code ??= t.toUpperCase();
      continue;
    }
    if (line.test(t)) {
      out.content_line ??= t.toUpperCase();
      continue;
    }
    if (t in rules.concept) {
      out.concept ??= rules.concept[t];
      continue;
    }
    if (!CODE_SHAPE.test(t)) continue;
    let code = t.toUpperCase();
    if (!known.has(code) && code.startsWith("M") && known.has(code.slice(1))) code = code.slice(1);
    if (known.has(code) || TEST_SHAPE.test(t)) {
      if (!out.product_codes.includes(code)) out.product_codes.push(code);
    } else if (!out.unknown_codes.includes(code)) out.unknown_codes.push(code);
  }
  return out;
}
function categoryOf(code, prefix) {
  return prefix[code.charAt(0).toUpperCase()] ?? null;
}
var DEFAULT_RULES, CODE_SHAPE, TEST_SHAPE, isTestCode, TEST_CATEGORY_NAMES, LEGACY_LETTER;
var init_tags = __esm({
  "src/lib/tags.ts"() {
    "use strict";
    DEFAULT_RULES = { staff_pattern: "^k[0-9]{3}$", line_pattern: "^a[1-5]$", concept: { c: "old", m: "new" } };
    CODE_SHAPE = /^[a-z]{1,4}[0-9]{1,}$/;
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
var SPU_SHAPE, spuOf, isSpuCode, fold, KEYWORDS, PREFIX_GROUP, NON_PRODUCT_NAME;
var init_spu_code = __esm({
  "src/lib/spu-code.ts"() {
    "use strict";
    SPU_SHAPE = /^[A-Z]{1,4}[0-9]{3,}$/;
    spuOf = (sku) => String(sku ?? "").replace(/^#/, "").trim().toUpperCase().split("-")[0].trim();
    isSpuCode = (code) => SPU_SHAPE.test(code);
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
function linkIndex(links) {
  const bySku = new Map(links.map((l) => [l.sku_code, l]));
  const byTest = /* @__PURE__ */ new Map();
  for (const l of links) byTest.set(l.test_code, [...byTest.get(l.test_code) ?? [], l]);
  return { bySku, byTest };
}
function testPhaseCodes(codes, publishedAt, links) {
  if (!links.length) return codes;
  const { bySku, byTest } = linkIndex(links);
  const day = vnDate(publishedAt);
  const out = /* @__PURE__ */ new Set();
  for (const c of codes) {
    const l = bySku.get(c) ?? byTest.get(c)?.[0];
    if (!l) {
      out.add(c);
      continue;
    }
    if (day < l.launch_date) out.add(l.test_code);
  }
  return [...out];
}
async function assertCanLink(user) {
  if (!isRndEditor(user) && user.role !== "media") throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD / R&D / Media g\u1EAFn m\xE3 SPU");
}
async function linkSpu(user, productId, rawSku, launchDate, note) {
  await assertCanLink(user);
  const sku = spuOf(rawSku).replace(/\s+/g, "");
  if (!SKU_SHAPE.test(sku)) throw new Error("M\xE3 SPU ph\u1EA3i l\xE0 1\u20134 ch\u1EEF c\xE1i + \xEDt nh\u1EA5t 3 s\u1ED1, VD N0123");
  if (isTestCode(sku)) throw new Error("\u0110\xE2y l\xE0 m\xE3 test \u2014 nh\u1EADp m\xE3 SPU th\u01B0\u01A1ng m\u1EA1i c\u1EE7a Sapo");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(launchDate)) throw new Error("Ch\u1ECDn ng\xE0y m\u1EDF b\xE1n");
  const { data: p } = await sb.rnd().from("products").select("id, code, stage, entry_source").eq("id", productId).maybeSingle();
  if (!p) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu");
  if (!p.code || !isTestCode(p.code)) throw new Error("Ch\u1EC9 m\u1EABu mang m\xE3 SPU test (lu\u1ED3ng Media) m\u1EDBi c\u1EA7n g\u1EAFn SPU. M\u1EABu R&D d\xF9ng th\u1EB3ng m\xE3 SPU");
  let ownerToDrop = null;
  const { data: owner } = await sb.rnd().from("products").select("id, stage, code").eq("code", sku).maybeSingle();
  if (owner && owner.id !== productId) {
    if (owner.stage) throw new Error(`M\xE3 ${sku} \u0111\xE3 thu\u1ED9c m\u1ED9t m\u1EABu R&D kh\xE1c`);
    const [d, t, h] = await Promise.all([
      sb.rnd().from("decisions").select("id", { count: "exact", head: true }).eq("product_id", owner.id),
      sb.rnd().from("test_sessions").select("id", { count: "exact", head: true }).eq("product_id", owner.id),
      sb.rnd().from("handoffs").select("id", { count: "exact", head: true }).eq("product_id", owner.id)
    ]);
    if ((d.count ?? 0) + (t.count ?? 0) + (h.count ?? 0) > 0) throw new Error(`M\xE3 ${sku} \u0111ang c\xF3 k\u1EBFt lu\u1EADn / phi\xEAn test c\u1EE7a m\u1ED9t m\u1EABu kh\xE1c \u2014 x\u1EED l\xFD m\u1EABu \u0111\xF3 tr\u01B0\u1EDBc`);
    ownerToDrop = owner.id;
  }
  const { error } = await sb.rnd().from("product_code_links").insert({
    product_id: productId,
    test_code: p.code,
    sku_code: sku,
    launch_date: launchDate,
    note: note.trim() || null,
    created_by: user.id
  });
  if (error) throw new Error(error.code === "23505" ? `M\xE3 ${sku} \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EAFn cho m\u1EABu kh\xE1c` : error.message);
  if (ownerToDrop) {
    await sb.rnd().from("evaluations").delete().eq("code", sku);
    await sb.rnd().from("product_events").delete().eq("product_id", ownerToDrop);
    const { error: de } = await sb.rnd().from("products").delete().eq("id", ownerToDrop);
    if (de) throw new Error(`\u0110\xE3 g\u1EAFn m\xE3 SPU nh\u01B0ng ch\u01B0a xo\xE1 \u0111\u01B0\u1EE3c m\u1EABu t\u1EF1 sinh c\u0169: ${de.message}`);
  }
  await sb.rnd().from("product_events").insert({ product_id: productId, actor_id: user.id, action: "spu_linked", changes: { spu: [null, sku], launch_date: [null, launchDate] } });
  return { sku };
}
async function unlinkSpu(user, linkId) {
  await assertCanLink(user);
  const { data: l } = await sb.rnd().from("product_code_links").select("id, product_id, sku_code").eq("id", linkId).maybeSingle();
  if (!l) throw new Error("Kh\xF4ng t\xECm th\u1EA5y li\xEAn k\u1EBFt");
  const { error } = await sb.rnd().from("product_code_links").delete().eq("id", linkId);
  if (error) throw new Error(error.message);
  await sb.rnd().from("product_events").insert({ product_id: l.product_id, actor_id: user.id, action: "spu_unlinked", changes: { spu: [l.sku_code, null] } });
}
var vnDate, SKU_SHAPE;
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
    SKU_SHAPE = /^[A-Z]{1,4}[0-9]{3,}$/;
  }
});

// src/lib/meta/graph.ts
function appSecretProof(token) {
  const secret = process.env.FB_APP_SECRET;
  return secret ? (0, import_node_crypto2.createHmac)("sha256", secret).update(token).digest("hex") : null;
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
var import_node_crypto2, GRAPH_VERSION, GRAPH, GraphError, RATE_LIMIT_CODES, TRANSIENT_CODES;
var init_graph = __esm({
  "src/lib/meta/graph.ts"() {
    "use strict";
    init_server_only();
    import_node_crypto2 = require("node:crypto");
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

// src/lib/meta/metrics.ts
var PAGE_DAILY_COLUMNS, POST_COLUMNS;
var init_metrics = __esm({
  "src/lib/meta/metrics.ts"() {
    "use strict";
    PAGE_DAILY_COLUMNS = {
      page_media_view: "views",
      page_total_media_view_unique: "viewers",
      page_post_engagements: "engagements",
      page_daily_follows_unique: "new_follows",
      page_daily_unfollows_unique: "unfollows",
      page_views_total: "page_views",
      page_video_views: "video_views"
    };
    POST_COLUMNS = {
      post_media_view: "views",
      post_total_media_view_unique: "viewers",
      post_reactions_by_type_total: "reactions",
      post_clicks: "clicks",
      post_video_views: "video_views"
    };
  }
});

// src/lib/platforms.ts
function kindOf(type, permalink) {
  if (permalink?.includes("/reel/") || permalink?.includes("/shorts/")) return "reel";
  if (type === "added_video") return "video";
  if (type === "added_photos") return "photo";
  if (type === "mobile_status_update") return "status";
  return "other";
}
var init_platforms = __esm({
  "src/lib/platforms.ts"() {
    "use strict";
  }
});

// src/lib/system-log.ts
async function logSystem(e) {
  try {
    const { error } = await sb.core().from("system_logs").insert({
      kind: e.kind,
      ok: e.ok,
      summary: e.summary.slice(0, 500),
      detail: e.detail ?? null,
      actor_id: e.actor?.id ?? null,
      actor_name: e.actor?.name ?? null,
      source: e.actor ? "user" : "auto"
    });
    if (error) {
      if (!/system_logs|schema cache|does not exist/i.test(error.message)) console.error("[system-log]", error.message);
      return;
    }
    if (Math.random() < 0.02) await sb.core().from("system_logs").delete().lt("at", new Date(Date.now() - 180 * 864e5).toISOString());
  } catch (err) {
    console.error("[system-log]", err);
  }
}
async function logged(kind, roles, run, summarize, detail) {
  const actor = actorOf(await requireActionUser(roles));
  const t0 = Date.now();
  try {
    const r = await run();
    const ok2 = !r.error;
    await logSystem({ kind, ok: ok2, summary: ok2 ? summarize(r) : String(r.error), detail: { ms: Date.now() - t0, ...ok2 && detail ? detail(r) : {} }, actor });
    return r;
  } catch (e) {
    await logSystem({ kind, ok: false, summary: e instanceof Error ? e.message : String(e), detail: { ms: Date.now() - t0 }, actor });
    throw e;
  }
}
var actorOf;
var init_system_log = __esm({
  "src/lib/system-log.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_session_worker();
    actorOf = (u) => ({ id: u.id, name: u.full_name || u.email });
  }
});

// src/lib/sync/snapshots.ts
var snapshots_exports = {};
__export(snapshots_exports, {
  pruneSnapshots: () => pruneSnapshots,
  snapshotPosts: () => snapshotPosts
});
async function snapshotPosts(rows, opts = {}) {
  const cutoff = Date.now() - 45 * DAY_MS;
  const day = opts.date ?? vnDay2(Date.now());
  const picked = opts.includeOld ? rows : rows.filter((r) => Date.parse(r.published_at) >= cutoff);
  const full = picked.map((r) => ({
    post_id: r.id,
    date: day,
    views: Number(r.views) || 0,
    reactions: Number(r.reactions) || 0,
    viewers: Number(r.viewers) || 0,
    clicks: Number(r.clicks) || 0,
    ...r.comments === null || r.comments === void 0 ? {} : { comments: Number(r.comments) || 0 }
  }));
  let level = 0;
  for (let i = 0; i < full.length; i += 500) {
    const part = full.slice(i, i + 500);
    const shape = (l) => l === 0 ? part : l === 1 ? part.map(({ comments: _c, ...r }) => (void _c, r)) : part.map(({ post_id, date, views, reactions }) => ({ post_id, date, views, reactions }));
    for (; ; ) {
      const { error } = await sb.social().from("post_daily").upsert(shape(level));
      if (!error) break;
      if (error.code !== "42703" && error.code !== "PGRST204" || level === 2) return;
      level = level + 1;
    }
  }
}
async function pruneSnapshots() {
  await sb.social().from("post_daily").delete().lt("date", vnDay2(Date.now() - 120 * DAY_MS));
}
var DAY_MS, vnDay2;
var init_snapshots = __esm({
  "src/lib/sync/snapshots.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_vn_date();
    DAY_MS = 864e5;
    vnDay2 = (ms) => VN_DAY_FMT.format(new Date(ms));
  }
});

// src/lib/sku-overrides.ts
async function loadSkuOverrides() {
  try {
    return new Map((await cached()).map((r) => [r.sku.toUpperCase(), r.spu_code]));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
function applyOverrides(rows, overrides) {
  if (!overrides.size) return rows;
  for (const r of rows) {
    const o2 = overrides.get(r.sku.toUpperCase());
    if (o2) r.code = o2;
  }
  return rows;
}
var cached;
var init_sku_overrides = __esm({
  "src/lib/sku-overrides.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    cached = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().from("sku_spu_overrides").select("sku, spu_code").order("sku").range(a, b)),
      ["sku-overrides", "v2"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
  }
});

// src/lib/spu-alias.ts
async function loadSpuAliases() {
  try {
    return new Map((await cached2()).map((r) => [r.old_code.toUpperCase(), r.new_code.toUpperCase()]));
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
var cached2, canonOf;
var init_spu_alias = __esm({
  "src/lib/spu-alias.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    cached2 = unstable_cache(
      async () => fetchAll((a, b) => sb.sales().from("spu_aliases").select("old_code, new_code").order("old_code").range(a, b)),
      ["spu-aliases", "v1"],
      { tags: [TAG.spuData], revalidate: 21600 }
    );
    canonOf = (aliases) => (code) => aliases.get(code.toUpperCase()) ?? code;
  }
});

// src/lib/date-range.ts
function resolveRange(range, today2) {
  const monthStart = `${today2.slice(0, 8)}01`;
  if (range === "today") return { from: today2, to: today2 };
  if (range === "this_month") return { from: monthStart, to: today2 };
  if (range === "last_month") {
    const end = shiftDay(monthStart, -1);
    return { from: `${end.slice(0, 8)}01`, to: end };
  }
  const n = Number(range);
  if ([7, 30, 90, 365].includes(n)) return { from: shiftDay(today2, -(n - 1)), to: today2 };
  return null;
}
var DAY_MS2, shiftDay;
var init_date_range = __esm({
  "src/lib/date-range.ts"() {
    "use strict";
    DAY_MS2 = 864e5;
    shiftDay = (d, n) => new Date(Date.parse(d) + n * DAY_MS2).toISOString().slice(0, 10);
  }
});

// src/lib/format.ts
function fmtCompact(n) {
  const f = (v) => v < 10 ? v.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : Math.round(v).toLocaleString("vi-VN");
  const a = Math.abs(n);
  if (a >= 999500) return `${f(n / 1e6)} Tr`;
  if (a >= 1e3) return `${f(n / 1e3)}K`;
  return Math.round(n).toLocaleString("vi-VN");
}
var fmtInt;
var init_format = __esm({
  "src/lib/format.ts"() {
    "use strict";
    fmtInt = (n) => Math.round(n).toLocaleString("vi-VN");
  }
});

// src/lib/data.ts
var data_exports = {};
__export(data_exports, {
  CHANNELS: () => CHANNELS,
  OVERVIEW_METRICS: () => OVERVIEW_METRICS,
  RANGE_PRESETS: () => RANGE_PRESETS,
  addDays: () => addDays2,
  daysBetween: () => daysBetween,
  fmtCompact: () => fmtCompact,
  fmtDate: () => fmtDate,
  fmtDateTime: () => fmtDateTime,
  fmtInt: () => fmtInt,
  fmtMoney: () => fmtMoney,
  fmtMoneyShort: () => fmtMoneyShort,
  getAccounts: () => getAccounts,
  getDailyMetrics: () => getDailyMetrics,
  getLatestSyncLogs: () => getLatestSyncLogs,
  getPosts: () => getPosts,
  getPostsPage: () => getPostsPage,
  getPostsPageCached: () => getPostsPageCached,
  getProductInfo: () => getProductInfo,
  getSalesByChannel: () => getSalesByChannel,
  limitByTeams: () => limitByTeams,
  parseFilters: () => parseFilters,
  previousPeriod: () => previousPeriod,
  scopePageIds: () => scopePageIds,
  todayVN: () => todayVN
});
function todayVN() {
  return VN_DAY_FMT.format(/* @__PURE__ */ new Date());
}
function addDays2(date, n) {
  return new Date(Date.parse(date) + n * DAY_MS3).toISOString().slice(0, 10);
}
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS3) + 1;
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
function previousPeriod(f) {
  const n = daysBetween(f.from, f.to);
  return { from: addDays2(f.from, -n), to: addDays2(f.from, -1) };
}
async function getDailyMetrics(channelIds, from, to) {
  const rows = await fetchAll((a, b) => sb.social().from("channel_daily").select("channel_id, date, views, viewers, new_follows, engagements, video_views").in("channel_id", channelIds).gte("date", from).lte("date", to).order("date").order("channel_id").range(a, b));
  return rows.flatMap((r) => Object.keys(OVERVIEW_METRICS).map((m) => ({ account_id: r.channel_id, metric: m, date: r.date, value: Number(r[m]) })));
}
async function getSalesByChannel(code, from, to) {
  const rows = await loadDailySales({ codes: [code], from, to, keepWarranty: true });
  const by = /* @__PURE__ */ new Map();
  for (const r of rows) by.set(r.channel, (by.get(r.channel) ?? 0) + r.qty_sold - r.qty_returned);
  return [...by].map(([channel, qty_net]) => ({ channel, qty_net })).sort((a, b) => b.qty_net - a.qty_net);
}
async function getPosts(channelIds, from, to) {
  return fetchAll((a, b) => sb.social().from("posts").select("id, channel_id, published_at, kind, message, hashtags, product_codes, unknown_codes, content_line, concept, staff_code, permalink_url, thumbnail_url, views, viewers, reactions, comments, shares, clicks, video_views").in("channel_id", channelIds).gte("published_at", `${from}T00:00:00+07:00`).lte("published_at", `${to}T23:59:59+07:00`).order("published_at", { ascending: false }).range(a, b));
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
  const missing3 = [];
  for (const c of unique) {
    const cached6 = catalogCache.get(c);
    if (cached6) out[c] = cached6;
    else missing3.push(c);
  }
  if (missing3.length) {
    const chunks2 = [];
    for (let i = 0; i < missing3.length; i += 200) chunks2.push(missing3.slice(i, i + 200));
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
        const item2 = { product_code: p.code, name: o2?.name || p.name, image_url: o2?.image_url ?? p.image_url };
        catalogCache.set(p.code, item2);
        out[p.code] = item2;
      }
    }
  }
  return out;
}
function fmtMoneyShort(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} t\u1EF7`;
  if (a >= 1e6) return `${(n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
  return fmtMoney(n);
}
var DAY_MS3, RANGE_PRESETS, CHANNELS, one, isDate, limitByTeams, getAccounts, OVERVIEW_METRICS, getPostsPageCached, catalogCache, getLatestSyncLogs, fmtMoney, fmtDate, fmtDateTime;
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
    DAY_MS3 = 864e5;
    RANGE_PRESETS = [7, 30, 90, 365];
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
    OVERVIEW_METRICS = {
      views: "L\u01B0\u1EE3t xem",
      viewers: "Ng\u01B0\u1EDDi xem",
      new_follows: "Theo d\xF5i m\u1EDBi",
      engagements: "T\u01B0\u01A1ng t\xE1c",
      video_views: "L\u01B0\u1EE3t xem video"
    };
    getPostsPageCached = unstable_cache(getPostsPage, ["posts-page", "v1"], { tags: [TAG.sync], revalidate: 21600 });
    catalogCache = /* @__PURE__ */ new Map();
    getLatestSyncLogs = unstable_cache(async () => {
      const { data, error } = await sb.core().from("sync_runs").select("job, channel_id, status, message, finished_at").order("started_at", { ascending: false }).limit(200);
      if (error) throw error;
      const seen = /* @__PURE__ */ new Map();
      for (const l of data) {
        const key2 = `${l.job}|${l.channel_id ?? ""}`;
        if (!seen.has(key2)) seen.set(key2, l);
      }
      return [...seen.values()];
    }, ["sync-logs"], { tags: [TAG.sync], revalidate: 600 });
    fmtMoney = (n) => `${Math.round(n).toLocaleString("vi-VN")}\u0111`;
    fmtDate = (d) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(typeof d === "string" ? new Date(d.length === 10 ? `${d}T12:00:00+07:00` : d) : d);
    fmtDateTime = (d) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
  }
});

// src/lib/staff-teams.ts
function buildStaffMatcher(profiles) {
  const ps = profiles.map((p) => ({ ...p, tk: nameTokens(p.name), code: p.teamCode ?? p.team, kd: shiftOf(p.name) }));
  const cache2 = /* @__PURE__ */ new Map();
  return (sapoName) => {
    const key2 = (sapoName ?? "").trim();
    if (!key2) return null;
    if (cache2.has(key2)) return cache2.get(key2);
    const a = nameTokens(key2), hint = hintOf(key2);
    let out = null;
    if (a.length >= 2 || a.length === 1 && hint) {
      let cand = ps.filter((p) => a.every((w) => p.tk.includes(w)));
      if (!cand.length) cand = ps.filter((p) => p.tk.length >= 2 && p.tk.every((w) => a.includes(w)));
      if (hint) cand = cand.filter((p) => p.code === hint || p.team === hint);
      const kd = shiftOf(key2);
      if (kd) {
        const same = cand.filter((p) => p.kd === kd);
        if (same.length) cand = same;
      }
      const teams = [...new Set(cand.map((p) => p.team))];
      if (teams.length === 1) out = teams[0];
    }
    cache2.set(key2, out);
    return out;
  };
}
async function loadStaffTeams() {
  if (cached3 && Date.now() - cached3.at < 6e5) return cached3.fn;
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
  cached3 = { at: Date.now(), fn };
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
async function saveStaffNames(names) {
  const uniq = [...new Set(names.map((n) => (n ?? "").trim()).filter(Boolean))];
  const out = { names: uniq.length, matched: 0, unmatched: [], saved: false };
  if (!uniq.length) return out;
  const live = await loadStaffTeams();
  const manual = /* @__PURE__ */ new Set();
  try {
    for (let i = 0; i < uniq.length; i += 200) {
      const { data, error } = await sb.sales().from("staff_teams").select("sapo_name").eq("source", "manual").in("sapo_name", uniq.slice(i, i + 200));
      if (error) throw error;
      for (const r of data ?? []) manual.add(String(r.sapo_name));
    }
    const now4 = (/* @__PURE__ */ new Date()).toISOString();
    const rows = uniq.filter((n) => !manual.has(n)).map((n) => ({ sapo_name: n, team: live(n), source: "auto", updated_at: now4 }));
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.sales().from("staff_teams").upsert(rows.slice(i, i + 500), { onConflict: "sapo_name" });
      if (error) throw error;
    }
    out.saved = true;
  } catch {
  }
  const lookup = await loadStaffLookup();
  for (const n of uniq) {
    if (lookup(n)) out.matched++;
    else out.unmatched.push(n);
  }
  return out;
}
var TEAM_ALIAS, SUFFIX_TEAM, NOISE, fold2, words, nameTokens, hintOf, shiftOf, cached3;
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
    cached3 = null;
  }
});

// src/lib/rnd-options.ts
var OPTION_KEYS, CYCLE, o, DEFAULT_OPTIONS, optionValues, DRAFT_ORDER, PLACED_ORDER, normOrderStatus, draftStatuses, flagged;
var init_rnd_options = __esm({
  "src/lib/rnd-options.ts"() {
    "use strict";
    OPTION_KEYS = {
      line: "D\xF2ng SP",
      material: "Ch\u1EA5t li\u1EC7u",
      stone: "Lo\u1EA1i \u0111\xE1",
      color: "M\xE0u s\u1EAFc (xi)",
      unit: "\u0110\u01A1n v\u1ECB t\xEDnh",
      supplier: "Nh\xE0 cung c\u1EA5p / x\u01B0\u1EDFng",
      ref_platform: "Ngu\u1ED3n tham kh\u1EA3o",
      source_status: "Source",
      order_status: "Tr\u1EA1ng th\xE1i \u0111\u1EB7t h\xE0ng / s\u1EA3n xu\u1EA5t",
      media_type: "Y\xEAu c\u1EA7u n\u1ED9i dung (media)",
      kill_reason: "L\xFD do kill",
      review: "\u0110\xE1nh gi\xE1 hi\u1EC7u qu\u1EA3"
    };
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
    optionValues = (opts) => opts.map((x) => x.value);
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
var STAGES, RND_TEAM_NAME, HAND_VIDEO_TYPE, CRAFT_VIDEO_TYPE, isCraftOnly, stageIndex, trafficFrom, PRODUCT_GROUPS, COLLECTION_FIELDS, MONEY_FIELDS, APPROVAL_FROM_LABEL, APPROVAL_TO_LABEL, MEDIA_STATUS_FROM, REVIEW_FROM, COMMERCIAL_YES, COMMERCIAL_NO, GROUP_OPTS, canDeleteProduct;
var init_pipeline_constants = __esm({
  "src/lib/pipeline-constants.ts"() {
    "use strict";
    init_vn_date();
    STAGES = ["p0", "p1", "p2", "p3", "p4", "p5", "p6"];
    RND_TEAM_NAME = "PT S\u1EA3n Ph\u1EA9m";
    HAND_VIDEO_TYPE = "Quay s\u1EA3n ph\u1EA9m";
    CRAFT_VIDEO_TYPE = "Quay ch\u1EBF t\xE1c";
    isCraftOnly = (t) => !!t && t.split(/\s*,\s*/).every((x) => x === CRAFT_VIDEO_TYPE);
    stageIndex = (s) => STAGES.indexOf(s);
    trafficFrom = (p) => p.stage && p.created_at ? VN_DAY_FMT.format(new Date(p.created_at)) : null;
    PRODUCT_GROUPS = { gmv: "GMV", traffic: "Traffic", profit: "Profit", return: "Return" };
    COLLECTION_FIELDS = [
      "name",
      "line",
      "category",
      "material",
      "stone",
      "size",
      "description",
      "ref_url",
      "ref_platform",
      "ref_metrics",
      "price_ref",
      "product_group",
      "expected_cost",
      "expected_price",
      "team_id"
    ];
    MONEY_FIELDS = ["price_ref", "expected_cost", "expected_price"];
    APPROVAL_FROM_LABEL = { "B\u1EA3n nh\xE1p": "draft", "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\xE3 duy\u1EC7t": "approved", "T\u1EEB ch\u1ED1i": "rejected" };
    APPROVAL_TO_LABEL = Object.fromEntries(Object.entries(APPROVAL_FROM_LABEL).map(([k, v]) => [v, k]));
    MEDIA_STATUS_FROM = { "Ch\u1EDD x\u1EED l\xFD": "todo", "\u0110ang quay": "doing", "Ho\xE0n th\xE0nh": "done" };
    REVIEW_FROM = { "Ch\u1EDD duy\u1EC7t": "pending", "\u0110\u1EA1t": "pass", "S\u1EEDa l\u1EA1i": "redo" };
    COMMERCIAL_YES = "Th\u01B0\u01A1ng m\u1EA1i ho\xE1";
    COMMERCIAL_NO = "Kh\xF4ng th\u01B0\u01A1ng m\u1EA1i ho\xE1";
    GROUP_OPTS = Object.entries(PRODUCT_GROUPS).map(([, v], i) => ({ value: v, color: i + 1 }));
    canDeleteProduct = (u, p) => u.role === "admin" || p.stage === "p0" && (u.role === "rnd" || p.created_by === u.id);
  }
});

// src/lib/pipeline.ts
async function getTeams(activeOnly = false) {
  const all = await allTeams();
  return activeOnly ? all.filter((t) => t.is_active) : all;
}
async function getRndOptions() {
  const o2 = { ...DEFAULT_OPTIONS, ...await rndOptionsRaw() };
  const hadDraft = o2.order_status.some((x) => x.flag === "draft");
  const list = o2.order_status.map((x) => !hadDraft && x.value === "\u0110\u1EB7t h\xE0ng" ? { value: DRAFT_ORDER, color: 18, flag: "draft" } : { ...x, value: normOrderStatus(x.value) });
  o2.order_status = list.some((x) => x.flag === "draft") ? list : [{ value: DRAFT_ORDER, color: 18, flag: "draft" }, ...list];
  return o2;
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

// packages/ncptsp-core/shim/next-server.ts
function after(task) {
  void Promise.resolve().then(() => task());
}
var init_next_server = __esm({
  "packages/ncptsp-core/shim/next-server.ts"() {
    "use strict";
  }
});

// src/lib/video-daily.ts
var video_daily_exports = {};
__export(video_daily_exports, {
  checkVideoDaily: () => checkVideoDaily,
  rebuildVideoViews: () => rebuildVideoViews,
  refreshVideoDaily: () => refreshVideoDaily
});
async function refreshVideoDaily(opts = {}) {
  const t0 = Date.now();
  try {
    const db = sb.sales();
    let fact = null;
    if (opts.full) {
      const today2 = dayStr(new Date(Date.now() + 7 * 36e5));
      const startedAt = (/* @__PURE__ */ new Date()).toISOString();
      const parts = [];
      for (let lo = -359; lo <= 0; lo += 60) {
        const last = lo + 60 > 0;
        const { data, error } = await db.rpc("refresh_video_fact", { p_from: addDay(today2, lo), p_to: addDay(today2, Math.min(lo + 60, 1)), ...last ? { p_mark_at: startedAt } : {} });
        if (error) return missing(error) ? { ok: false, skipped: true, error: "Ch\u01B0a ch\u1EA1y migration 089", ms: Date.now() - t0 } : { ok: false, error: `refresh_video_fact: ${error.message}`, ms: Date.now() - t0 };
        parts.push(data);
      }
      fact = parts;
    } else {
      const { data, error } = await db.rpc("refresh_video_fact");
      if (error) return missing(error) ? { ok: false, skipped: true, error: "Ch\u01B0a ch\u1EA1y migration 089", ms: Date.now() - t0 } : { ok: false, error: `refresh_video_fact: ${error.message}`, ms: Date.now() - t0 };
      fact = data;
      if (data?.skipped) return { ok: false, skipped: true, error: "Ch\u01B0a d\u1EF1ng \u0111\u1EA7y \u0111\u1EE7 l\u1EA7n \u0111\u1EA7u \u2014 b\u1EA5m \u201CD\u1EF1ng \u0111\u1EA7y \u0111\u1EE7\u201D tr\u01B0\u1EDBc", fact, ms: Date.now() - t0 };
    }
    const d = await db.rpc("refresh_video_daily");
    if (d.error) return { ok: false, error: `refresh_video_daily: ${d.error.message}`, fact, ms: Date.now() - t0 };
    const cm = await db.rpc("refresh_channel_market");
    if (cm.error) console.error("[video-daily] refresh_channel_market l\u1ED7i (th\u1ECB tr\u01B0\u1EDDng k\xEAnh c\xF3 th\u1EC3 c\u0169):", cm.error.message);
    let g = await db.rpc("refresh_video_views");
    for (let a = 1; a <= 2 && g.error && /timeout/i.test(g.error.message); a++) {
      await new Promise((r) => setTimeout(r, 3e3 * a));
      g = await db.rpc("refresh_video_views");
    }
    if (g.error) console.error("[video-daily] refresh_video_views l\u1ED7i (View / View 3N s\u1EBD kh\xF4ng m\u1EDBi):", g.error.message);
    return { ok: true, fact, daily: d.data, growth: g.error ? { error: g.error.message } : g.data, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), ms: Date.now() - t0 };
  }
}
async function checkVideoDaily() {
  const { data, error } = await sb.sales().rpc("video_parity");
  if (error) return { ok: false, error: missing(error) ? "Ch\u01B0a ch\u1EA1y migration 089" : error.message };
  const p = data;
  return { ok: p.only_old === 0 && p.only_new === 0 && p.diff_videos === 0, ...p };
}
async function rebuildVideoViews() {
  try {
    const db = sb.sales();
    const [v, p] = await Promise.all([
      db.from("video_views_daily").select("day").order("day", { ascending: false }).limit(1).maybeSingle(),
      sb.social().from("post_daily").select("date").order("date", { ascending: false }).limit(1).maybeSingle()
    ]);
    const have = v.data?.day ?? "\u2014", src = p.data?.date ?? "\u2014";
    const cm = await db.rpc("refresh_channel_market");
    if (cm.error) console.error("[video-daily] refresh_channel_market l\u1ED7i:", cm.error.message);
    let g = await db.rpc("refresh_video_views");
    for (let a = 1; a <= 2 && g.error && /timeout/i.test(g.error.message); a++) {
      await new Promise((r) => setTimeout(r, 3e3 * a));
      g = await db.rpc("refresh_video_views");
    }
    if (g.error) {
      console.error("[video-daily] l\u01B0\u1EDBi an to\xE0n d\u1EF1ng l\u1EA1i view L\u1ED6I:", g.error.message);
      return { ran: true, reason: `d\u1EF1ng l\u1EA1i L\u1ED6I (b\u1EA3ng \u0111ang \u1EDF ${have}, ngu\u1ED3n ${src}): ${g.error.message}` };
    }
    return { ran: true, reason: `\u0111\xE3 d\u1EF1ng l\u1EA1i (tr\u01B0\u1EDBc \u0111\xF3 \u1EDF ${have}, ngu\u1ED3n ${src})`, result: g.data };
  } catch (e) {
    return { ran: false, reason: e instanceof Error ? e.message : String(e) };
  }
}
var missing, dayStr, addDay;
var init_video_daily = __esm({
  "src/lib/video-daily.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    missing = (e) => !!e && (e.code === "PGRST202" || e.code === "42883" || e.code === "42P01" || /could not find the function|does not exist/i.test(e.message ?? ""));
    dayStr = (d) => d.toISOString().slice(0, 10);
    addDay = (s, n) => dayStr(new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5));
  }
});

// src/lib/team-lines.ts
function dateSlices(today2, firstCut = "2026-01-01") {
  const cuts = [];
  for (let d = /* @__PURE__ */ new Date(`${firstCut}T00:00:00Z`); d.toISOString().slice(0, 10) <= today2; d.setUTCMonth(d.getUTCMonth() + 1)) cuts.push(d.toISOString().slice(0, 10));
  return [null, ...cuts].map((from, i) => [from, cuts[i] ?? null]);
}
async function refreshTeamLines(force = false) {
  try {
    const db = sb.sales();
    let months = null;
    if (!force) {
      const m = await db.from("team_lines_meta").select("dirty").eq("id", 1).maybeSingle();
      if (m.error) return { ok: false, error: m.error.message };
      if (m.data && m.data.dirty === false) {
        const d2 = await db.from("team_lines_dirty").select("month").order("month");
        const list2 = d2.error ? [] : (d2.data ?? []).map((r) => String(r.month));
        if (!list2.length) return { ok: true, skipped: true };
        months = monthRanges(list2);
      }
    }
    const begin = await db.rpc("team_lines_begin");
    if (begin.error) return { ok: false, error: begin.error.message };
    const teams = await db.rpc("team_lines_teams");
    if (teams.error) return { ok: false, error: teams.error.message };
    const list = teams.data ?? [];
    const slices = dateSlices(new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10));
    let byRange = true;
    const call3 = async (fn, args) => {
      let res = await db.rpc(fn, args);
      for (let a = 0; a < 2 && res.error && isTimeout3(res.error.message); a++) {
        await new Promise((r) => setTimeout(r, 1500 * (a + 1)));
        res = await db.rpc(fn, args);
      }
      return res;
    };
    for (const team of list) {
      if (months) {
        for (const [from, to] of months) {
          const res2 = await call3("team_lines_part_range", { p_team: team, p_from: from, p_to: to });
          if (res2.error) return { ok: false, error: `team_lines_part_range(${team}, ${from} \u2192 ${to}): ${res2.error.message}`, teams: list.length };
        }
        continue;
      }
      if (byRange) {
        for (const [from, to] of slices) {
          const res2 = await call3("team_lines_part_range", { p_team: team, p_from: from, p_to: to });
          if (res2.error && (res2.error.code === "PGRST202" || /could not find the function/i.test(res2.error.message))) {
            byRange = false;
            break;
          }
          if (res2.error) return { ok: false, error: `team_lines_part_range(${team}, ${from ?? "\u2026"} \u2192 ${to ?? "\u2026"}): ${res2.error.message}`, teams: list.length };
        }
        if (byRange) continue;
      }
      const res = await call3("team_lines_part", { p_team: team });
      if (res.error) return { ok: false, error: `team_lines_part(${team}): ${res.error.message}`, teams: list.length };
    }
    const fin = await db.rpc("team_lines_finish", months ? { p_started: begin.data, p_full: false } : { p_started: begin.data });
    if (fin.error) return { ok: false, error: fin.error.message };
    const d = fin.data;
    return { ok: true, clean: !!d?.clean, rows: d?.rows, teams: list.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
var isTimeout3;
var init_team_lines = __esm({
  "src/lib/team-lines.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_read_split();
    isTimeout3 = (m) => /timeout|canceling statement/i.test(m ?? "");
  }
});

// src/lib/spu-summary-build.ts
function buildSummaryTables(rows, today2, runId) {
  const summary = rows.map((r) => ({
    run_id: runId,
    code: r.code,
    name: r.name,
    grp: r.group,
    variants: r.variants,
    image: r.image,
    stock_by: r.stockBy,
    stock_total: Object.values(r.stockBy).reduce((a, b) => a + b, 0),
    avail_by: r.availBy,
    incoming: r.incoming,
    age_days: r.ageDays,
    age_approx: !!r.ageApprox,
    sold30: r.sold30,
    sold_by_team: r.soldBy,
    video_teams: r.teams,
    search_text: normSearch(`${r.code} ${r.name}`)
  }));
  const sales = [];
  for (const r of rows) {
    const m = /* @__PURE__ */ new Map();
    for (const l of r.sales) {
      const k = `${l.age}|${l.team ?? ""}`;
      m.set(k, (m.get(k) ?? 0) + l.qty);
    }
    for (const [k, qty] of m) {
      const i = k.indexOf("|");
      sales.push({ run_id: runId, code: r.code, day: addDays3(today2, -Number(k.slice(0, i))), team: k.slice(i + 1), qty });
    }
  }
  const videos = [];
  for (const r of rows) {
    const m = /* @__PURE__ */ new Map();
    for (const v of r.vids) {
      const day = addDays3(today2, -v.age), k = `${day}|${v.channelId ?? ""}`;
      const cur = m.get(k) ?? { run_id: runId, code: r.code, day, channel_id: v.channelId ?? "", team: v.team ?? "", platform: v.platform ?? "FB", videos: 0, views: 0 };
      cur.videos += 1;
      cur.views += v.views;
      m.set(k, cur);
    }
    videos.push(...m.values());
  }
  return { summary, sales, videos };
}
var DAY3, addDays3, normSearch;
var init_spu_summary_build = __esm({
  "src/lib/spu-summary-build.ts"() {
    "use strict";
    DAY3 = 864e5;
    addDays3 = (d, n) => new Date(Date.parse(d) + n * DAY3).toISOString().slice(0, 10);
    normSearch = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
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
var spu_rules_exports = {};
__export(spu_rules_exports, {
  SPU_RULES_KEY: () => SPU_RULES_KEY,
  loadSpuRules: () => loadSpuRules,
  loadVideoWinRules: () => loadVideoWinRules,
  mergeSpuRules: () => mergeSpuRules
});
function salesRules(v) {
  const d = DEFAULT_SPU_RULES.sales;
  const slowBelow = Math.max(1, Math.round(num(v?.slowBelow, d.slowBelow)));
  const normalBelow = Math.round(num(v?.normalBelow, d.normalBelow));
  return normalBelow > slowBelow ? { slowBelow, normalBelow } : d;
}
function winRules(v) {
  const d = DEFAULT_SPU_RULES.win;
  const t = v?.traffic ?? {}, o2 = v?.order ?? {};
  const int2 = (x, def, min, max = 1e9) => Math.min(max, Math.max(min, Math.round(num(x, def, min))));
  return {
    traffic: { days: int2(t?.days, d.traffic.days, 1, 30), views: int2(t?.views, d.traffic.views, 1), comments: int2(t?.comments, d.traffic.comments, 0) },
    order: { days: int2(o2?.days, d.order.days, 1, 30), qty: int2(o2?.qty, d.order.qty, 1) }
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

// src/lib/spu-winflags.ts
var spu_winflags_exports = {};
__export(spu_winflags_exports, {
  EMPTY_WIN: () => EMPTY_WIN,
  computeWinFlags: () => computeWinFlags,
  loadLaunchWinFlags: () => loadLaunchWinFlags,
  loadLaunchWinFlagsByMarket: () => loadLaunchWinFlagsByMarket,
  loadRollingWin: () => loadRollingWin,
  loadRollingWinByMarket: () => loadRollingWinByMarket
});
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
    const end = addDays4(f, rules.traffic.days - 1);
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
    const end = addDays4(f, rules.order.days - 1);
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
    to: addDays4(a.to, a.rules.order.days),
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
    (after2, limit) => {
      let q = postsQuery();
      if (after2) q = q.gt("published_at", after2);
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
  const norm5 = { ...a, codes: a.codes ? [...new Set(a.codes.map((c) => c.toUpperCase()))].sort() : void 0, pageIds: a.pageIds ? [...a.pageIds].sort() : null, salesPageIds: a.salesPageIds === void 0 ? void 0 : a.salesPageIds ? [...a.salesPageIds].sort() : null, channels: [...a.channels].sort() };
  let out;
  try {
    out = await cached4(norm5);
  } catch {
    out = await computeFromDb(norm5);
  }
  return { wt: new Set(out.wt), order: new Set(out.order) };
}
async function rollingFromDb(a) {
  const salesPages = a.salesPageIds !== void 0 ? a.salesPageIds : a.pageIds;
  const [gainRes, sales] = await Promise.all([
    heavyRpc(() => sb.sales().rpc("spu_traffic_gain", { p: { today: a.today, days: a.rules.traffic.days, ...a.pageIds ? { channels: a.pageIds } : {} } })),
    loadDailySales({
      from: addDays4(a.today, -(a.rules.order.days - 1)),
      to: a.today,
      channels: a.channels.length ? a.channels : void 0,
      pageIds: salesPages ? salesPages.length ? salesPages : ["-"] : void 0
    })
  ]);
  const wt = [];
  let meta = { base: addDays4(a.today, -a.rules.traffic.days), trafficReady: false, videos: 0, unknownVideos: 0 };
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
  const today2 = a.today ?? vnDay3((/* @__PURE__ */ new Date()).toISOString());
  const norm5 = { today: today2, pageIds: a.pageIds ? [...a.pageIds].sort() : null, salesPageIds: a.salesPageIds === void 0 ? void 0 : a.salesPageIds ? [...a.salesPageIds].sort() : null, channels: [...a.channels].sort(), rules: a.rules };
  let out;
  try {
    out = await rollingCached(norm5);
  } catch {
    out = await rollingFromDb(norm5);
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
var DAY4, addDays4, vnDay3, cached4, EMPTY_WIN, rollingCached, idsOf, union;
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
    DAY4 = 864e5;
    addDays4 = (d, n) => new Date(Date.parse(d) + n * DAY4).toISOString().slice(0, 10);
    vnDay3 = (iso) => VN_DAY_FMT.format(new Date(iso));
    cached4 = unstable_cache(async (a) => computeFromDb(a), ["spu-winflags", "v3"], { tags: [TAG.spuData], revalidate: 21600 });
    EMPTY_WIN = { wt: /* @__PURE__ */ new Set(), order: /* @__PURE__ */ new Set() };
    rollingCached = unstable_cache(async (a) => {
      const r = await rollingFromDb(a);
      if (!r.meta.trafficReady) throw new Error("spu_traffic_gain ch\u01B0a t\xEDnh \u0111\u01B0\u1EE3c");
      return r;
    }, ["spu-rollingwin", "v2"], { tags: [TAG.spuData], revalidate: 21600 });
    idsOf = (a, m) => (a.pageIds ?? a.poolIds).filter((id) => (a.markets[id] ?? "vn") === m);
    union = (x, y) => /* @__PURE__ */ new Set([...x, ...y]);
  }
});

// src/lib/channel-market.ts
var channel_market_exports = {};
__export(channel_market_exports, {
  DEFAULT_MARKET: () => DEFAULT_MARKET,
  MARKET_OPTIONS: () => MARKET_OPTIONS,
  loadChannelMarkets: () => loadChannelMarkets,
  marketForSql: () => marketForSql,
  parseMarket: () => parseMarket
});
async function loadChannelMarkets() {
  try {
    return await cached5();
  } catch {
    return {};
  }
}
var DEFAULT_MARKET, MARKET_OPTIONS, parseMarket, marketForSql, cached5;
var init_channel_market = __esm({
  "src/lib/channel-market.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_admin();
    init_cache_tags();
    DEFAULT_MARKET = "vn";
    MARKET_OPTIONS = [{ value: "all", label: "T\u1EA5t c\u1EA3" }, { value: "vn", label: "Trong n\u01B0\u1EDBc" }, { value: "intl", label: "N\u01B0\u1EDBc ngo\xE0i" }];
    parseMarket = (v) => v === "all" || v === "intl" || v === "vn" ? v : DEFAULT_MARKET;
    marketForSql = (m) => m === "vn" || m === "intl" ? m : "";
    cached5 = unstable_cache(async () => {
      const { data, error } = await sb.sales().from("channel_market").select("channel_id, market").limit(5e3);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.channel_id, r.market]));
    }, ["channel-market", "v1"], { tags: [TAG.channels, TAG.spuData], revalidate: 3600 });
  }
});

// src/lib/video-win-data.ts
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
function spuVideos(row, opt, today2) {
  const end = opt.endAge ?? 0;
  return row.vids.filter((v) => v.age >= end && v.age < end + opt.days).map((v) => ({
    id: v.id ?? "",
    title: v.title?.trim() || "(kh\xF4ng c\xF3 n\u1ED9i dung)",
    platform: v.platform ?? "FB",
    channel: v.channel ?? "\u2014",
    team: v.team ?? null,
    date: new Date(Date.parse(today2) - v.age * 864e5).toISOString().slice(0, 10),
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
var spu_dash_exports = {};
__export(spu_dash_exports, {
  DASH_GROUPS: () => DASH_GROUPS,
  dashFromSql: () => dashFromSql,
  dashLegacy: () => dashLegacy,
  dashRpcParams: () => dashRpcParams,
  loadDashSpu: () => loadDashSpu,
  warmDashSpu: () => warmDashSpu
});
function dashLegacy(rows, q) {
  const { days, endAge, teams, rules: R, win } = q;
  const period = rows.map((r) => viewOf(r, { wh: null, days, endAge, rules: R, teams, pageIds: q.pageIds ?? void 0, win }));
  const company = rows.map((r) => viewOf(r, { wh: null, days, endAge, rules: R, win }));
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
  const vids = alertViews.filter((v) => v.flags.inStock && v.videos > 0).flatMap((v) => spuVideos(v.row, { days, endAge }, q.today).map((x) => ({ x, code: v.row.code }))).sort((a, b) => b.x.views - a.x.views);
  return { s0, s1, winNow, s1Codes, videoCats, videoGroups, stockStatus, activeCodes: new Set(act.map((v) => v.row.code)), alertViews, vids: { total: vids.length, items: vids.slice(0, q.limit) } };
}
async function dashFromSql(d, q) {
  const accounts = await getAccounts();
  const chan = new Map(accounts.map((a) => [a.id, a]));
  const vnDay9 = (iso) => VN_DAY_FMT.format(new Date(iso));
  const PLATFORM2 = { facebook: "FB", instagram: "IG", tiktok: "TT" };
  const items = d.alerts.top_videos.map((t) => {
    const ch = chan.get(t.channel_id);
    return { code: t.code, x: { id: t.id, title: "(kh\xF4ng c\xF3 n\u1ED9i dung)", platform: ch ? PLATFORM2[ch.platform] ?? "FB" : "FB", channel: ch?.name ?? "\u2014", team: null, date: vnDay9(t.published_at), views: Number(t.views), url: null, thumb: null } };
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
async function warmDashSpu(q) {
  try {
    await dashRpc(dashRpcParams(q));
  } catch {
  }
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

// src/lib/spu-summary.ts
var spu_summary_exports = {};
__export(spu_summary_exports, {
  checkSpuSummary: () => checkSpuSummary,
  postsChangedSinceSummary: () => postsChangedSinceSummary,
  refreshSpuSummary: () => refreshSpuSummary,
  scheduleSpuSummaryRefresh: () => scheduleSpuSummaryRefresh,
  summaryNeedsRefresh: () => summaryNeedsRefresh
});
async function refreshSpuSummary() {
  const r = await refreshSpuSummaryRun();
  await logSystem({
    kind: "refresh_summary",
    ok: r.ok,
    summary: r.ok ? `${r.spus.toLocaleString("vi-VN")} SPU, ${r.salesRows.toLocaleString("vi-VN")} d\xF2ng b\xE1n, ${r.videoRows.toLocaleString("vi-VN")} d\xF2ng video \xB7 ${(r.ms / 1e3).toFixed(1)} gi\xE2y` : r.error,
    detail: r.ok ? { spus: r.spus, salesRows: r.salesRows, videoRows: r.videoRows, ms: r.ms } : void 0
  });
  return r;
}
async function refreshSpuSummaryRun() {
  const t0 = Date.now();
  const db = sb.sales();
  const probe = await db.from("spu_summary_meta").select("run_id").eq("id", 1).maybeSingle();
  if (probe.error) return { ok: false, error: isMissing(probe.error) ? MIGRATION_MSG : probe.error.message };
  const today2 = todayVN();
  void refreshTeamLines().catch(() => null);
  let useSql = process.env.SPU_VIDEO_SOURCE !== "posts";
  if (useSql) {
    const probe2 = await db.rpc("fill_summary_videos", { p_run: 0 });
    if (probe2.error) useSql = false;
  }
  if (useSql) {
    const vd = await refreshVideoDaily();
    if (!vd.ok) useSql = false;
  }
  const [rows, meta] = useSql ? await loadSpuRowsLight().then((x) => [x.rows, x.meta]) : await Promise.all([loadSpuRows(), loadSpuMeta()]);
  const runId = Date.now();
  const { summary, sales, videos } = buildSummaryTables(rows, today2, runId);
  if (!useSql && !videos.length) return { ok: false, error: "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c video g\u1EAFn m\xE3 (c\xF3 th\u1EC3 DB \u0111ang b\u1EADn) \u2014 gi\u1EEF nguy\xEAn b\u1EA3ng t\u1ED5ng h\u1EE3p c\u0169" };
  const insert = async (table, data) => {
    for (let i = 0; i < data.length; i += CHUNK) {
      const { error } = await db.from(table).insert(data.slice(i, i + CHUNK));
      if (error) return error;
    }
    return null;
  };
  let videoRows = videos.length;
  try {
    for (const [table, data] of useSql ? [["spu_summary", summary], ["spu_sales_daily", sales]] : [["spu_summary", summary], ["spu_sales_daily", sales], ["spu_video_daily", videos]]) {
      const error = await insert(table, data);
      if (error) {
        await Promise.all(["spu_summary", "spu_sales_daily", "spu_video_daily"].map((t) => db.from(t).delete().eq("run_id", runId)));
        return { ok: false, error: isMissing(error) ? MIGRATION_MSG : `Ghi ${table} l\u1ED7i: ${error.message}` };
      }
    }
    if (useSql) {
      const PARTS = 6;
      let total = 0, failure = "";
      for (let part = 0; part < PARTS && !failure; part++) {
        let res = await db.rpc("fill_summary_videos", { p_run: runId, p_part: part, p_parts: PARTS });
        for (let a = 0; a < 2 && res.error && /timeout/i.test(res.error.message); a++) {
          await new Promise((r) => setTimeout(r, 1500 * (a + 1)));
          res = await db.rpc("fill_summary_videos", { p_run: runId, p_part: part, p_parts: PARTS });
        }
        if (res.error) failure = `fill_summary_videos ph\u1EA7n ${part + 1}/${PARTS} l\u1ED7i: ${res.error.message}`;
        else total += res.data?.rows ?? 0;
      }
      if (failure || !total) {
        await Promise.all(["spu_summary", "spu_sales_daily", "spu_video_daily"].map((t) => db.from(t).delete().eq("run_id", runId)));
        return { ok: false, error: failure || "B\u1EA3ng video_daily r\u1ED7ng \u2014 gi\u1EEF nguy\xEAn b\u1EA3ng t\u1ED5ng h\u1EE3p c\u0169" };
      }
      videoRows = total;
    }
    const { error: e2 } = await db.from("spu_summary_meta").update({
      run_id: runId,
      refreshed_at: (/* @__PURE__ */ new Date()).toISOString(),
      duration_ms: Date.now() - t0,
      spus: summary.length,
      sales_rows: sales.length,
      video_rows: videoRows,
      sales_source: meta.salesSource,
      sales_lines: meta.salesLines,
      sales_qty: meta.salesQty,
      sales_from: meta.salesFrom,
      sales_to: meta.salesTo,
      skus: meta.skus,
      team_qty: meta.teamQty
    }).eq("id", 1);
    if (e2) return { ok: false, error: isMissing(e2) ? MIGRATION_MSG : `Chuy\u1EC3n l\u01B0\u1EE3t l\u1ED7i: ${e2.message}` };
    await Promise.all(["spu_summary", "spu_sales_daily", "spu_video_daily"].map((t) => db.from(t).delete().neq("run_id", runId)));
  } catch (e) {
    const err = e;
    return { ok: false, error: isMissing(err) ? MIGRATION_MSG : err.message ?? "L\u1ED7i kh\xF4ng r\xF5" };
  }
  bustSoft(TAG.spuData);
  try {
    const [{ loadSpuRules: loadSpuRules2 }, { loadRollingWinByMarket: loadRollingWinByMarket2 }, { warmDashSpu: warmDashSpu2 }, { loadChannelMarkets: loadChannelMarkets2 }, { getAccounts: getAccounts2, parseFilters: parseFilters2, daysBetween: daysBetween2, todayVN: todayVN2 }] = await Promise.all([Promise.resolve().then(() => (init_spu_rules(), spu_rules_exports)), Promise.resolve().then(() => (init_spu_winflags(), spu_winflags_exports)), Promise.resolve().then(() => (init_spu_dash(), spu_dash_exports)), Promise.resolve().then(() => (init_channel_market(), channel_market_exports)), Promise.resolve().then(() => (init_data(), data_exports))]);
    const [rules, markets, accounts] = await Promise.all([loadSpuRules2(), loadChannelMarkets2(), getAccounts2()]);
    const poolIds = accounts.map((a) => a.id);
    const win = await loadRollingWinByMarket2({ pageIds: null, poolIds, markets, market: "vn", channels: [], rules: rules.win });
    const f = parseFilters2({}), today3 = todayVN2();
    await warmDashSpu2({
      today: today3,
      days: Math.max(1, daysBetween2(f.from, f.to)),
      endAge: Math.max(0, daysBetween2(f.to, today3) - 1),
      teams: [],
      pageIds: poolIds.filter((id) => (markets[id] ?? "vn") === "vn"),
      rules,
      limit: 8,
      win
    });
  } catch {
  }
  return { ok: true, runId, spus: summary.length, salesRows: sales.length, videoRows, ms: Date.now() - t0 };
}
async function checkSpuSummary() {
  const db = sb.sales();
  try {
    const [rows, { data: m, error: em }, sum, sales, vids] = await Promise.all([
      loadSpuRows(),
      db.from("spu_summary_meta").select("refreshed_at").eq("id", 1).maybeSingle(),
      fetchAll((a, b) => db.from("v_spu_summary").select("stock_total, avail_by, sold30").order("code").range(a, b)),
      fetchAll((a, b) => db.from("v_spu_sales_daily").select("qty").order("code").order("day").order("team").range(a, b)),
      fetchAll((a, b) => db.from("v_spu_video_daily").select("videos, views").order("code").order("day").order("channel_id").range(a, b))
    ]);
    if (em) return { error: isMissing(em) ? MIGRATION_MSG : em.message };
    const n = (v) => Number(v ?? 0);
    const lines = [
      ["S\u1ED1 SPU", rows.length, sum.length],
      ["T\u1ED5ng t\u1ED3n kho", rows.reduce((a, r) => a + Object.values(r.stockBy).reduce((x, y) => x + y, 0), 0), sum.reduce((a, r) => a + n(r.stock_total), 0)],
      ["T\u1ED5ng c\xF3 th\u1EC3 b\xE1n", rows.reduce((a, r) => a + Object.values(r.availBy ?? {}).reduce((x, y) => x + y, 0), 0), sum.reduce((a, r) => a + Object.values(r.avail_by ?? {}).reduce((x, y) => x + n(y), 0), 0)],
      ["T\u1ED5ng b\xE1n 30 ng\xE0y", rows.reduce((a, r) => a + n(r.sold30), 0), sum.reduce((a, r) => a + n(r.sold30), 0)],
      ["T\u1ED5ng s\u1ED1 b\xE1n theo ng\xE0y", rows.reduce((a, r) => a + r.sales.reduce((x, l) => x + l.qty, 0), 0), sales.reduce((a, r) => a + n(r.qty), 0)],
      ["S\u1ED1 video", rows.reduce((a, r) => a + r.vids.length, 0), vids.reduce((a, r) => a + n(r.videos), 0)],
      ["T\u1ED5ng l\u01B0\u1EE3t xem video", rows.reduce((a, r) => a + r.vids.reduce((x, v) => x + v.views, 0), 0), vids.reduce((a, r) => a + n(r.views), 0)]
    ].map(([name, live, summary]) => ({ name, live, summary, ok: live === summary }));
    return { ok: lines.every((l) => l.ok), refreshedAt: m?.refreshed_at ?? null, lines };
  } catch (e) {
    const err = e;
    return { error: isMissing(err) ? MIGRATION_MSG : err.message ?? "L\u1ED7i kh\xF4ng r\xF5" };
  }
}
async function summaryNeedsRefresh() {
  try {
    const { data: meta } = await sb.sales().from("spu_summary_meta").select("refreshed_at").limit(1).maybeSingle();
    if (!meta?.refreshed_at) return { yes: true, reason: "ch\u01B0a l\xE0m m\u1EDBi l\u1EA7n n\xE0o" };
    if (await postsChangedSinceSummary()) return { yes: true, reason: "b\xE0i g\u1EAFn m\xE3 \u0111\xE3 \u0111\u1ED5i k\u1EC3 t\u1EEB l\u1EA7n l\xE0m m\u1EDBi" };
    const { data: runs } = await sb.core().from("sync_runs").select("job").in("job", ["catalog", "retag", "videos_api"]).eq("status", "success").gt("finished_at", meta.refreshed_at).limit(1);
    if (runs?.length) return { yes: true, reason: `b\u01B0\u1EDBc \u0111\u1ED3ng b\u1ED9 "${runs[0].job}" xong sau l\u1EA7n l\xE0m m\u1EDBi` };
    const { data: imp } = await sb.sales().from("imported_order_lines").select("updated_at").gt("updated_at", meta.refreshed_at).limit(1);
    if (imp?.length) return { yes: true, reason: "\u0111\xE3 nh\u1EADp file s\u1ED1 b\xE1n sau l\u1EA7n l\xE0m m\u1EDBi" };
    return { yes: false, reason: "ch\u01B0a c\xF3 g\xEC \u0111\u1ED5i k\u1EC3 t\u1EEB l\u1EA7n l\xE0m m\u1EDBi" };
  } catch {
    return { yes: true, reason: "kh\xF4ng ki\u1EC3m tra \u0111\u01B0\u1EE3c n\xEAn l\xE0m m\u1EDBi cho ch\u1EAFc" };
  }
}
async function postsChangedSinceSummary() {
  try {
    const { data: meta, error: mErr } = await sb.sales().from("spu_summary_meta").select("refreshed_at").limit(1).maybeSingle();
    if (mErr || !meta?.refreshed_at) return true;
    const { data: last, error: pErr } = await sb.social().from("posts").select("updated_at").in("kind", ["video", "reel"]).neq("product_codes", "{}").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (pErr) return true;
    return !!last?.updated_at && Date.parse(last.updated_at) > Date.parse(meta.refreshed_at);
  } catch {
    return true;
  }
}
function scheduleSpuSummaryRefresh() {
  if (process.env.SPU_SUMMARY_REFRESH === "off") return;
  const run = async () => {
    if (running2) {
      again = true;
      return;
    }
    running2 = true;
    try {
      do {
        again = false;
        const r = await refreshSpuSummary();
        if (!r.ok) console.error("l\xE0m m\u1EDBi b\u1EA3ng t\u1ED5ng h\u1EE3p SPU l\u1ED7i:", r.error);
      } while (again);
    } finally {
      running2 = false;
    }
  };
  try {
    after(run);
  } catch {
    void run();
  }
}
var CHUNK, MIGRATION_MSG, isMissing, running2, again;
var init_spu_summary = __esm({
  "src/lib/spu-summary.ts"() {
    "use strict";
    init_server_only();
    init_next_server();
    init_admin();
    init_data();
    init_cache_tags();
    init_spu_data();
    init_video_daily();
    init_team_lines();
    init_spu_summary_build();
    init_system_log();
    CHUNK = 1e3;
    MIGRATION_MSG = "Ch\u01B0a ch\u1EA1y migration 059 trong Supabase (b\u1EA3ng t\u1ED5ng h\u1EE3p SPU ch\u01B0a c\xF3)";
    isMissing = (e) => !!e && (e.code === "42P01" || e.code === "PGRST205" || /spu_summary|spu_sales_daily|spu_video_daily/.test(e.message ?? ""));
    running2 = false;
    again = false;
  }
});

// src/lib/spu-data.ts
var spu_data_exports = {};
__export(spu_data_exports, {
  invalidateSpuRows: () => invalidateSpuRows,
  loadSpuMeta: () => loadSpuMeta,
  loadSpuRows: () => loadSpuRows,
  loadSpuRowsLight: () => loadSpuRowsLight,
  loadVideoDetails: () => loadVideoDetails
});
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
async function loadSpuMeta() {
  await loadSpuRows();
  return cache.meta;
}
async function loadSpuRows() {
  if (cache && Date.now() - cache.at < 3e5) return cache.rows;
  return (await computeSpuRows(false)).rows;
}
async function computeSpuRows(light) {
  const today2 = todayVN();
  const since = addDays5(today2, -29);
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
    loadSold30(since, today2, (staff, tags) => isAdsTags(tags) || teamOfTags(tags) === ADS_TEAM ? ADS_TEAM : staffTeam(staff) ?? teamOfTags(tags), teamOfChannel, canon),
    light ? Promise.resolve([]) : loadVideoPosts(today2),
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
      a.d += s.stock * Math.max(0, dayDiff(s.start_date, today2));
      ageW.set(s.code, a);
    }
  }
  const ageApprox = /* @__PURE__ */ new Set();
  if (receipts.bySku.size && receipts.first) {
    const floorAge = Math.max(0, dayDiff(receipts.first, today2));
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
        a.d += take * Math.max(0, dayDiff(date, today2));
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
      age: Math.max(0, dayDiff(vnDay4(p.published_at), today2)),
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
async function loadVideoPosts(today2) {
  const edges = [1, -29, -79, -129, -194, -259, -329, -(VIDEO_DAYS - 1)].map((n) => `${addDays5(today2, n)}T00:00:00+07:00`);
  for (let attempt2 = 0; attempt2 < 2; attempt2++) {
    try {
      const parts = await Promise.all(edges.slice(0, -1).map((hi, i) => (i === 0 ? recentVideos : olderVideos)(edges[i + 1], hi)));
      return parts.flat().sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0).map(([id, channel_id, published_at, views, product_codes]) => ({ id, channel_id, published_at, views, product_codes }));
    } catch (e) {
      console.error("loadVideoPosts l\u1ED7i:", e instanceof Error ? e.message : e);
      if (attempt2 === 0) await new Promise((r) => setTimeout(r, 2e3));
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
async function loadSold30(since, today2, teamOfLine, teamOfChannel, canon = (c) => c) {
  const out = /* @__PURE__ */ new Map(), byTeam = /* @__PURE__ */ new Map(), saleLines = /* @__PURE__ */ new Map();
  const add = (code, qty, team, day) => {
    out.set(code, (out.get(code) ?? 0) + qty);
    (saleLines.get(code) ?? saleLines.set(code, []).get(code)).push({ age: Math.max(0, dayDiff(day, today2)), qty, team });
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
        days.push(vnDay4(r.ordered_at));
        add(canon(spuOf(r.code)), n, team, vnDay4(r.ordered_at));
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
var DAY5, vnDay4, dayDiff, addDays5, PLATFORM, ADS_TEAM, ADS_TAGS, isAdsTags, VIDEO_DAYS, cache, invalidateSpuRows, loadSpuRowsLight, videoChunk, recentVideos, olderVideos, skuSummaryCached, IMG_BASE, ownImagesCached, ownNamesCached, excludedCached, isCraftName, receiptsCached, CATALOG_CHUNK, CATALOG_CHUNKS, catalogChunk, stockCached, orderGroupsCached;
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
    vnDay4 = (iso) => VN_DAY_FMT.format(new Date(iso));
    dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY5);
    addDays5 = (d, n) => new Date(Date.parse(d) + n * DAY5).toISOString().slice(0, 10);
    PLATFORM = { facebook: "FB", instagram: "IG", tiktok: "TT" };
    ADS_TEAM = "ADS";
    ADS_TAGS = ["page_id_1659994180936411", "page_HuyK - Trang s\u1EE9c thi\u1EBFt k\u1EBF"].map((t) => t.toLowerCase());
    isAdsTags = (tags) => !!tags && tags.split(",").some((t) => ADS_TAGS.includes(t.trim().toLowerCase()));
    VIDEO_DAYS = 360;
    cache = null;
    invalidateSpuRows = (soft = false) => {
      cache = null;
      if (soft) bustSoft(TAG.spuData);
      else bust(TAG.spuData);
      void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then((m) => m.scheduleSpuSummaryRefresh()).catch(() => {
      });
    };
    loadSpuRowsLight = () => computeSpuRows(true);
    videoChunk = (revalidate) => unstable_cache(
      async (fromIso, toIso2) => {
        try {
          return await splitOnTimeout(Date.parse(fromIso), Date.parse(toIso2), 2, async (a, b) => {
            const fast = await heavyRpc(() => sb.sales().rpc("video_posts_chunk", { p_from: new Date(a).toISOString(), p_to: new Date(b).toISOString() }), 2, 2e3);
            if (fast.error) throw fast.error;
            return fast.data;
          });
        } catch (e) {
          if (!isMissingFunction(e)) throw e;
        }
        const rows = await fetchAll((a, b) => sb.social().from("posts").select("id, channel_id, published_at, views, product_codes").in("kind", ["video", "reel"]).neq("product_codes", "{}").gte("published_at", fromIso).lt("published_at", toIso2).order("published_at").order("id").range(a, b));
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

// src/lib/sync/api-videos.ts
async function apiFreshFacebook(ids, maxAgeHours = 72) {
  const fresh = /* @__PURE__ */ new Set();
  const check = async (id) => {
    try {
      const res = await fetch(`${BASE}/facebook/videos?limit=1&offset=0&channel_id=${encodeURIComponent(id)}`, { headers: { accept: "application/json", "user-agent": "ncptsp-sync/1.0" }, signal: AbortSignal.timeout(15e3), cache: "no-store" });
      if (!res.ok) return;
      const j = await res.json();
      const at = j.videos?.[0]?.updated_at ? Date.parse(j.videos[0].updated_at) : NaN;
      if ((j.total ?? 0) > 0 && Number.isFinite(at) && Date.now() - at <= maxAgeHours * 36e5) fresh.add(id);
    } catch {
    }
  };
  for (let i = 0; i < ids.length; i += 6) await Promise.all(ids.slice(i, i + 6).map(check));
  return fresh;
}
function hasProductCode(message, known) {
  return hashtagsOf(message).some((t) => {
    const u = t.toUpperCase();
    return known.has(u) || u.startsWith("M") && known.has(u.slice(1)) || TEST.test(t) || SHAPE3.test(t) && !STAFF.test(t) && !LINE.test(t);
  });
}
function normFacebook(v) {
  if (!v.video_id || !v.channel_id || !v.published_at) return null;
  return {
    id: String(v.video_id),
    channelId: String(v.channel_id),
    channelName: String(v.channel ?? ""),
    publishedAt: String(v.published_at),
    kind: v.kind === "reel" ? "reel" : "video",
    message: v.message ?? null,
    thumb: v.thumbnail_url ?? null,
    permalink: v.permalink_url ?? null,
    views: n0(v.views),
    viewers: n0(v.viewers),
    reactions: n0(v.reactions),
    comments: n0(v.comments),
    shares: n0(v.shares),
    statsAt: v.updated_at ?? null
  };
}
function normTikTok(v) {
  const username = String(v.username ?? v.channel ?? "").trim();
  const rawId = v.video_id ?? v.id;
  const at = v.published_at ?? (v.create_time ? new Date(Number(v.create_time) * 1e3).toISOString() : null);
  if (!rawId || !(username || v.channel_id) || !at) return null;
  const idStr = String(rawId);
  return {
    id: idStr.startsWith("tt:") ? idStr : `tt:${idStr}`,
    // cùng dạng mã bài với đồng bộ TikTok chính thức (tt:<id>) → không nhân đôi
    channelId: username ? tiktokChannel(username) : String(v.channel_id),
    channelName: username ? `@${username.replace(/^@/, "")}` : String(v.channel ?? ""),
    publishedAt: String(at),
    kind: "video",
    message: v.video_description ?? v.message ?? null,
    thumb: v.cover_image_url ?? v.thumbnail_url ?? null,
    permalink: v.share_url ?? v.permalink_url ?? null,
    views: n0(v.view_count ?? v.views),
    viewers: n0(v.viewers),
    reactions: n0(v.like_count ?? v.reactions),
    comments: n0(v.comment_count ?? v.comments),
    shares: n0(v.share_count ?? v.shares),
    statsAt: v.updated_at ?? null
  };
}
async function getPage(path, offset) {
  let lastErr;
  for (let n = 1; n <= 3; n++) {
    try {
      const res = await fetch(`${BASE}${path}?limit=${PAGE2}&offset=${offset}`, { headers: { accept: "application/json", "user-agent": "ncptsp-sync/1.0" }, signal: AbortSignal.timeout(12e4), cache: "no-store" });
      if (!res.ok) throw new Error(`API video ${path} tr\u1EA3 ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 2e3 * n));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
function thumbExpiresAt(url) {
  const fb = url?.match(/[?&]oe=([0-9A-Fa-f]+)/);
  if (fb) return parseInt(fb[1], 16) * 1e3;
  const tt = url?.match(/[?&]x-expires=(\d+)/);
  return tt ? Number(tt[1]) * 1e3 : 0;
}
async function loadKnownCodes() {
  const [catalog, rnd] = await Promise.all([
    fetchAll((a, b) => sb.sales().from("catalog").select("code").order("code").range(a, b)),
    fetchAll((a, b) => sb.rnd().from("products").select("code").order("id").range(a, b)).then((data) => ({ data }))
    // phân trang: bảng > 1.000 hồ sơ
  ]);
  return /* @__PURE__ */ new Set([...catalog.map((c) => c.code.toUpperCase()), ...(rnd.data ?? []).map((p) => String(p.code ?? "").toUpperCase()).filter(Boolean)]);
}
async function syncApiVideos(platform, opts = {}) {
  const t0 = Date.now(), cfg2 = VIDEO_SYNC, src = SOURCE[platform];
  const now4 = Date.now(), storeFrom = now4 - cfg2.storeDays * DAY6, recentFrom = now4 - cfg2.recentDays * DAY6;
  const known = opts.known ?? await loadKnownCodes();
  const first = await getPage(src.path, 0);
  const pages = [first.videos];
  const offsets = Array.from({ length: Math.max(0, Math.ceil(first.total / PAGE2) - 1) }, (_, i) => (i + 1) * PAGE2);
  for (let i = 0; i < offsets.length; i += 3) pages.push(...await Promise.all(offsets.slice(i, i + 3).map((o2) => getPage(src.path, o2).then((p) => p.videos))));
  let read5 = 0;
  const candidates = [];
  const apiUpdated = /* @__PURE__ */ new Map();
  const apiNewest = /* @__PURE__ */ new Map();
  for (const page of pages) for (const raw of page) {
    read5++;
    const v = src.norm(raw);
    if (v?.statsAt) {
      const t = Date.parse(v.statsAt);
      if (Number.isFinite(t) && t > (apiUpdated.get(v.channelId) ?? 0)) apiUpdated.set(v.channelId, t);
    }
    if (v) {
      const t = Date.parse(v.publishedAt);
      if (Number.isFinite(t) && t > (apiNewest.get(v.channelId) ?? 0)) apiNewest.set(v.channelId, t);
    }
    if (!v || Date.parse(v.publishedAt) < storeFrom || !hasProductCode(v.message, known)) continue;
    candidates.push(v);
  }
  const [stored, channels] = await Promise.all([
    fetchAllByKey(
      // theo id (khoá duy nhất) thay cho OFFSET — xem lib/paging.ts
      (after2, limit) => {
        let q = sb.social().from("posts").select("id, views, viewers, reactions, comments, shares, thumbnail_url").eq("platform", platform);
        if (after2) q = q.gt("id", after2);
        return q.order("id").limit(limit);
      },
      (r) => r.id,
      () => fetchAll((a, b) => sb.social().from("posts").select("id, views, viewers, reactions, comments, shares, thumbnail_url").eq("platform", platform).order("id").range(a, b))
    ),
    fetchAll((a, b) => sb.social().from("channels").select("id, name, platform, is_active, last_synced_at").order("id").range(a, b))
  ]);
  const have = new Map(stored.map((p) => [p.id, p]));
  const chan = new Map(channels.map((c) => [c.id, c.is_active]));
  const res = { platform, apiTotal: first.total, read: read5, candidates: candidates.length, written: 0, created: 0, recent: 0, viral: 0, thumbs: 0, newChannels: 0, skippedInactive: 0, seconds: 0 };
  if (platform === "facebook" && apiUpdated.size) {
    const staleMs = Date.now() - API_STALE_DAYS * DAY6;
    const activeFrom = Date.now() - API_ACTIVE_DAYS * DAY6;
    const idle = channels.filter((c) => c.is_active && c.platform === "facebook" && apiUpdated.has(c.id) && apiUpdated.get(c.id) < staleMs);
    const quiet = idle.filter((c) => (apiNewest.get(c.id) ?? 0) < activeFrom).length;
    const stale = idle.filter((c) => (apiNewest.get(c.id) ?? 0) >= activeFrom).map((c) => ({ id: c.id, name: c.name.trim(), days: Math.floor((Date.now() - apiUpdated.get(c.id)) / DAY6), direct: !!c.last_synced_at })).sort((a, b) => b.days - a.days);
    res.staleApi = stale.length;
    if (!opts.dryRun) {
      const value = { at: (/* @__PURE__ */ new Date()).toISOString(), days: API_STALE_DAYS, activeDays: API_ACTIVE_DAYS, quiet, channels: stale };
      await sb.core().from("settings").upsert({ key: "api_stale_channels", value }, { onConflict: "key" });
    }
  }
  const toWrite = [], viralIds = /* @__PURE__ */ new Set();
  for (const v of candidates) {
    if (chan.get(v.channelId) === false) {
      res.skippedInactive++;
      continue;
    }
    const cur = have.get(v.id);
    let why = null;
    if (!cur) why = "new";
    else {
      const dv = v.views - n0(cur.views);
      if (Date.parse(v.publishedAt) >= recentFrom) {
        if (dv || v.viewers !== n0(cur.viewers) || v.reactions !== n0(cur.reactions) || v.comments !== n0(cur.comments) || v.shares !== n0(cur.shares)) why = "recent";
      } else if (dv >= cfg2.viralAbs && dv >= cfg2.viralPct * Math.max(n0(cur.views), 1)) why = "viral";
      if (!why && v.thumb && thumbExpiresAt(cur.thumbnail_url) < now4 + cfg2.thumbMarginDays * DAY6 && thumbExpiresAt(v.thumb) > thumbExpiresAt(cur.thumbnail_url) && thumbExpiresAt(v.thumb) > now4) why = "thumb";
    }
    if (!why) continue;
    toWrite.push(v);
    if (why === "new") res.created++;
    else if (why === "recent") res.recent++;
    else if (why === "viral") {
      res.viral++;
      viralIds.add(v.id);
    } else res.thumbs++;
  }
  const newCh = /* @__PURE__ */ new Map();
  for (const v of toWrite) if (!chan.has(v.channelId)) newCh.set(v.channelId, (v.channelName || `K\xEAnh ${v.channelId}`).trim().slice(0, 200));
  if (newCh.size && !opts.dryRun) {
    const { error } = await sb.social().from("channels").upsert([...newCh].map(([id, name]) => ({ id, platform, name, is_active: true })), { onConflict: "id", ignoreDuplicates: true });
    if (error) throw error;
    await lazy.bust("channels");
  }
  res.newChannels = newCh.size;
  const rows = toWrite.map((v) => ({
    id: v.id,
    channel_id: v.channelId,
    platform,
    published_at: v.publishedAt,
    kind: v.kind,
    message: v.message,
    permalink_url: v.permalink,
    thumbnail_url: v.thumb,
    hashtags: hashtagsOf(v.message),
    views: v.views,
    viewers: v.viewers,
    reactions: v.reactions,
    comments: v.comments,
    shares: v.shares,
    stats_at: v.statsAt ?? (/* @__PURE__ */ new Date()).toISOString()
  }));
  for (let i = 0; !opts.dryRun && i < rows.length; i += 1e3) {
    const { error } = await sb.social().from("posts").upsert(rows.slice(i, i + 1e3), { onConflict: "id" });
    if (error) throw error;
  }
  res.written = rows.length;
  if (opts.dryRun) {
    res.seconds = Math.round((Date.now() - t0) / 1e3);
    return res;
  }
  const snap = (r) => ({ id: r.id, published_at: r.published_at, views: r.views, reactions: r.reactions, viewers: r.viewers, clicks: 0, comments: r.comments });
  if (rows.length) {
    await lazy.snap(rows.map(snap));
    if (viralIds.size) {
      const yesterday = VN_DAY_FMT.format(new Date(Date.now() - DAY6));
      await lazy.snap(rows.filter((r) => viralIds.has(r.id)).flatMap((r) => {
        const cur = have.get(r.id);
        return cur ? [{ id: r.id, published_at: r.published_at, views: n0(cur.views), reactions: n0(cur.reactions), viewers: n0(cur.viewers), clicks: 0, comments: cur.comments }] : [];
      }), true, yesterday);
      await lazy.snap(rows.filter((r) => viralIds.has(r.id)).map(snap), true);
    }
  }
  res.seconds = Math.round((Date.now() - t0) / 1e3);
  return res;
}
async function runApiVideoSync(platforms = ["facebook", "tiktok"], by = null) {
  const started = /* @__PURE__ */ new Date();
  const results = [];
  const errors = [];
  const msg2 = (e) => e instanceof Error ? e.message : e?.message ?? JSON.stringify(e);
  try {
    const known = await loadKnownCodes();
    for (const p of platforms) {
      try {
        results.push(await syncApiVideos(p, { known }));
      } catch (e) {
        errors.push(`${p}: ${msg2(e)}`);
      }
    }
    if (results.some((r) => r.created)) await lazy.retag();
    if (results.some((r) => r.written)) {
      await lazy.spu();
      await lazy.video().catch(() => null);
      await lazy.bust("spuData");
    }
  } catch (e) {
    errors.push(msg2(e));
  }
  const summary = results.map((r) => `${r.platform === "facebook" ? "FB" : "TT"}: \u0111\u1ECDc ${r.read} \xB7 ghi ${r.written} (m\u1EDBi ${r.created}, \u0111ang \u0111\u0103ng ${r.recent}, viral ${r.viral}, \u1EA3nh ${r.thumbs}) \xB7 k\xEAnh m\u1EDBi ${r.newChannels}${r.staleApi ? ` \xB7 \u26A0 ${r.staleApi} k\xEAnh API \u0111\u1EE9ng y\xEAn > ${API_STALE_DAYS} ng\xE0y` : ""} \xB7 ${r.seconds}s`).join(" | ");
  const message = [summary, ...errors].filter(Boolean).join(" | ").slice(0, 900);
  await sb.core().from("sync_runs").insert({ job: "videos_api", status: errors.length && !results.length ? "error" : "success", message, started_at: started.toISOString(), finished_at: (/* @__PURE__ */ new Date()).toISOString() });
  await lazy.bust("sync");
  const w = results.reduce((n, r) => n + r.written, 0), c = results.reduce((n, r) => n + r.created, 0);
  await logSystem({
    kind: "sync_videos",
    ok: !errors.length,
    summary: errors.length ? errors.join(" | ") : `Ghi ${w.toLocaleString("vi-VN")} video (m\u1EDBi ${c.toLocaleString("vi-VN")}) t\u1EEB ${results.length} n\u1EC1n t\u1EA3ng`,
    detail: { results: results.map((r) => ({ platform: r.platform, read: r.read, written: r.written, created: r.created, seconds: r.seconds })), errors },
    actor: by
  });
  return errors.length ? { ok: false, error: errors.join(" | "), results } : { ok: true, results };
}
var lazy, BASE, VIDEO_SYNC, PAGE2, DAY6, STAFF, LINE, SHAPE3, TEST, hashtagsOf, n0, tiktokChannel, SOURCE, API_STALE_DAYS, API_ACTIVE_DAYS;
var init_api_videos = __esm({
  "src/lib/sync/api-videos.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_system_log();
    init_vn_date();
    lazy = {
      retag: async () => (await Promise.resolve().then(() => (init_sync(), sync_exports))).retagPosts(),
      snap: async (rows, includeOld = false, date) => (await Promise.resolve().then(() => (init_snapshots(), snapshots_exports))).snapshotPosts(rows, { includeOld, date }),
      bust: async (...tags) => {
        const m = await Promise.resolve().then(() => (init_cache_tags(), cache_tags_exports));
        m.bustSoft(...tags.map((k) => m.TAG[k]));
      },
      spu: async () => (await Promise.resolve().then(() => (init_spu_data(), spu_data_exports))).invalidateSpuRows(true),
      video: async () => (await Promise.resolve().then(() => (init_video_daily(), video_daily_exports))).refreshVideoDaily()
      // Pha B: nạp bảng video dựng trong SQL song song với đường cũ (chưa ai đọc)
    };
    BASE = (process.env.VIDEOS_API_URL ?? "https://channel-traffic.fastapicloud.dev").replace(/\/$/, "");
    VIDEO_SYNC = { storeDays: 400, recentDays: 45, viralAbs: 1e3, viralPct: 0.2, thumbMarginDays: 7 };
    PAGE2 = 1e4;
    DAY6 = 864e5;
    STAFF = /^k[0-9]{3}$/i;
    LINE = /^a[1-5]$/i;
    SHAPE3 = /^[a-z]{1,4}[0-9]{3,}$/i;
    TEST = /^t(?:[1-9][0-9]{4,}|[a-z]{1,2}[0-9]+)$/i;
    hashtagsOf = (m) => [...new Set((m ?? "").match(/#[\p{L}\p{N}_]+/gu)?.map((t) => t.slice(1).toLowerCase()) ?? [])];
    n0 = (x) => Number(x ?? 0) || 0;
    tiktokChannel = (username) => `ttu:${username.normalize("NFC").trim().toLowerCase()}`;
    SOURCE = {
      facebook: { path: "/facebook/videos", norm: normFacebook },
      tiktok: { path: "/tiktok/videos", norm: normTikTok }
    };
    API_STALE_DAYS = 7;
    API_ACTIVE_DAYS = 60;
  }
});

// src/lib/eval/views-window.ts
function gainInRange(a) {
  const lag = a.maxLag ?? 4;
  if (a.pubDay > a.to) return null;
  let end, exact = true;
  if (a.to >= a.today) end = a.cur;
  else if (a.end && gapDays(a.end.day, a.to) <= lag) end = a.end;
  else {
    end = a.cur;
    exact = false;
  }
  if (a.pubDay >= a.from) return { ...sub(end, ZERO), exact };
  const base = a.base && gapDays(a.base.day, shiftDay2(a.from, -1)) <= lag ? a.base : null;
  if (!base) return null;
  return { ...sub(end, base), exact };
}
function addGain(t, g, opts) {
  if (opts.published) {
    t.posts += 1;
    if (opts.video) t.videos += 1;
  }
  if (!g) {
    t.unknown += 1;
    return;
  }
  t.views += g.views;
  t.viewers += g.viewers;
  t.reactions += g.reactions;
  t.clicks += g.clicks;
  if (!g.exact) t.approx += 1;
}
var DAY7, shiftDay2, gapDays, sub, ZERO, emptyTotals;
var init_views_window = __esm({
  "src/lib/eval/views-window.ts"() {
    "use strict";
    DAY7 = 864e5;
    shiftDay2 = (d, n) => new Date(Date.parse(d) + n * DAY7).toISOString().slice(0, 10);
    gapDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY7);
    sub = (a, b) => ({
      views: Math.max(0, a.views - b.views),
      viewers: Math.max(0, a.viewers - b.viewers),
      reactions: Math.max(0, a.reactions - b.reactions),
      clicks: Math.max(0, a.clicks - b.clicks)
    });
    ZERO = { views: 0, viewers: 0, reactions: 0, clicks: 0 };
    emptyTotals = () => ({ ...ZERO, posts: 0, videos: 0, unknown: 0, approx: 0 });
  }
});

// src/lib/post-views.ts
async function snapshotsAt(postIds, day) {
  const out = /* @__PURE__ */ new Map();
  if (!postIds.length) return out;
  const chunks2 = [];
  for (let i = 0; i < postIds.length; i += 800) chunks2.push(postIds.slice(i, i + 800));
  const call3 = async (ids) => {
    for (let a = 0; a < 2; a++) {
      try {
        const r = await sb.social().rpc("post_stats_at", { p_post_ids: ids, p_day: day }).abortSignal(AbortSignal.timeout(25e3));
        if (!r.error) return r;
      } catch {
      }
    }
    return { data: null, error: { message: "post_stats_at: h\u1EBFt h\u1EA1n" } };
  };
  const results = [];
  for (let i = 0; i < chunks2.length; i += 16) results.push(...await Promise.all(chunks2.slice(i, i + 16).map(call3)));
  for (const { data, error } of results) {
    if (error) continue;
    for (const r of data ?? []) {
      out.set(r.post_id, { day: r.day, views: Number(r.views), viewers: Number(r.viewers), reactions: Number(r.reactions), clicks: Number(r.clicks) });
    }
  }
  return out;
}
async function snapshotsAtAllCoded(day) {
  const hit = bulkCache.get(day);
  if (hit && Date.now() - hit.at < 12e4) return hit.map;
  for (let attempt2 = 0; attempt2 < 2; attempt2++) {
    try {
      const r = await sb.social().rpc("post_stats_at_coded", { p_day: day }).abortSignal(AbortSignal.timeout(3e4));
      if (r.error || !Array.isArray(r.data)) continue;
      const map = /* @__PURE__ */ new Map();
      for (const x of r.data) {
        map.set(x.post_id, { day: x.day, views: Number(x.views), viewers: Number(x.viewers), reactions: Number(x.reactions), clicks: Number(x.clicks) });
      }
      bulkCache.set(day, { at: Date.now(), map });
      return map;
    } catch {
    }
  }
  return null;
}
async function snapshotsFor(postIds, day) {
  if (!postIds.length) return /* @__PURE__ */ new Map();
  const all = await snapshotsAtAllCoded(day);
  if (!all) return snapshotsAt(postIds, day);
  const out = /* @__PURE__ */ new Map();
  for (const id of postIds) {
    const v = all.get(id);
    if (v) out.set(id, v);
  }
  return out;
}
async function codeViewsInRange(posts, from, to) {
  const today2 = vnDay5(Date.now());
  const pubDay = new Map(posts.map((p) => [p.id, vnDay5(Date.parse(p.published_at))]));
  const old = posts.filter((p) => pubDay.get(p.id) < from).map((p) => p.id);
  const [endSnaps, baseSnaps] = await Promise.all([
    to < today2 ? snapshotsFor(posts.filter((p) => pubDay.get(p.id) <= to).map((p) => p.id), to) : /* @__PURE__ */ new Map(),
    old.length ? snapshotsFor(old, shiftDay2(from, -1)) : /* @__PURE__ */ new Map()
  ]);
  const out = /* @__PURE__ */ new Map();
  for (const p of posts) {
    const d = pubDay.get(p.id);
    if (d > to) continue;
    const g = gainInRange({
      pubDay: d,
      from,
      to,
      today: today2,
      cur: { views: Number(p.views), viewers: Number(p.viewers), reactions: Number(p.reactions), clicks: Number(p.clicks) },
      end: endSnaps.get(p.id),
      base: baseSnaps.get(p.id)
    });
    const published = d >= from;
    for (const c of p.product_codes) {
      const t = out.get(c) ?? emptyTotals();
      addGain(t, g, { published, video: p.kind === "video" || p.kind === "reel" });
      out.set(c, t);
    }
  }
  return out;
}
var vnDay5, bulkCache;
var init_post_views = __esm({
  "src/lib/post-views.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_views_window();
    init_vn_date();
    vnDay5 = (ms) => VN_DAY_FMT.format(new Date(ms));
    bulkCache = /* @__PURE__ */ new Map();
  }
});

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
function groupStatus(checks, match, enoughData) {
  if (rulesPass(checks, match)) return "pass";
  if (!enoughData) return "not_enough";
  const avg = checks.reduce((s, c) => s + c.progress, 0) / Math.max(1, checks.length);
  const best = Math.max(0, ...checks.map((c) => c.progress));
  return (match === "all" ? avg : best) >= 0.5 ? "partial" : "weak";
}
function decideAuto(salesPass, trafficPass, windowOver) {
  if (salesPass) return "win";
  if (trafficPass) return "win_traffic";
  return windowOver ? "fail" : "testing";
}
var rulesPass;
var init_rules = __esm({
  "src/lib/eval/rules.ts"() {
    "use strict";
    init_tags();
    rulesPass = (checks, match) => checks.length > 0 && (match === "all" ? checks.every((c) => c.pass) : checks.some((c) => c.pass));
  }
});

// src/lib/eval/engine.ts
async function inChunks(keys, read5, size = 200) {
  const out = [];
  for (let i = 0; i < keys.length; i += size * 4) {
    const batch = await Promise.all(Array.from({ length: 4 }, (_, k) => keys.slice(i + k * size, i + (k + 1) * size)).filter((c) => c.length).map((c) => read5(c)));
    for (const { data, error } of batch) {
      if (error) throw error;
      out.push(...data ?? []);
    }
  }
  return out;
}
async function evaluateAll(onProgress) {
  const today2 = vnDate2(/* @__PURE__ */ new Date());
  const at = (stage) => {
    try {
      void Promise.resolve(onProgress?.(stage)).catch(() => {
      });
    } catch {
    }
  };
  const [{ data: settings }, { data: defaults, error: tErr }] = await Promise.all([
    sb.core().from("settings").select("value").eq("key", "evaluation").maybeSingle(),
    sb.rnd().from("kpi_templates").select("goal_code, rules, match, min_days, min_views").eq("is_default", true).in("goal_code", ["sales", "traffic"])
  ]);
  if (tErr) throw tErr;
  const s = settings?.value ?? null;
  const salesKpi = defaults?.find((d) => d.goal_code === "sales");
  const trafficKpi = defaults?.find((d) => d.goal_code === "traffic");
  if (!s || !salesKpi || !trafficKpi) throw new Error("Thi\u1EBFu c\xE0i \u0111\u1EB7t \u0111\xE1nh gi\xE1 ho\u1EB7c m\u1EABu KPI m\u1EB7c \u0111\u1ECBnh c\u1EE7a Test Sales/Test Traffic");
  const EVAL_COLS = "id, channel_id, published_at, kind, product_codes, views, viewers, reactions, clicks";
  const posts = await fetchAllByKey(
    (after2, limit) => {
      let q = sb.social().from("posts").select(EVAL_COLS).neq("product_codes", "{}");
      if (after2) q = q.gt("published_at", after2);
      return q.order("published_at").order("id").limit(limit);
    },
    (r) => r.published_at,
    () => fetchAll((a, b) => sb.social().from("posts").select(EVAL_COLS).neq("product_codes", "{}").order("published_at").order("id").range(a, b))
  );
  at(`posts ${posts.length}`);
  const links = await loadCodeLinks();
  if (links.length) for (const p of posts) p.product_codes = testPhaseCodes(p.product_codes, p.published_at, links);
  const byCode = /* @__PURE__ */ new Map();
  for (const p of posts) for (const code of p.product_codes) byCode.set(code, [...byCode.get(code) ?? [], p]);
  for (const c of [...byCode.keys()]) if (!/^[A-Z]{1,4}[0-9]{3,}$/.test(c)) byCode.delete(c);
  if (!byCode.size) return { evaluated: 0, created: 0 };
  const allCodes = [...byCode.keys()];
  at(`ma ${allCodes.length}`);
  const existing = await inChunks(allCodes, (c) => sb.rnd().from("products").select("id, code, sapo_code, age_override, status, stage, origin, created_at, entry_source").in("code", c));
  const prodByCode = new Map(existing.map((p) => [p.code, p]));
  at(`products ${existing.length}`);
  const catalog = await inChunks([.../* @__PURE__ */ new Set([...allCodes, ...existing.map((p) => p.sapo_code).filter(Boolean)])], (c) => sb.sales().from("catalog").select("code, name, first_seen_at").in("code", c));
  const cat = new Map(catalog.map((c) => [c.code, c]));
  const missing3 = allCodes.filter((c) => !prodByCode.has(c));
  if (missing3.length) {
    const { error } = await sb.rnd().from("products").upsert(missing3.map((code) => ({
      code,
      name: cat.get(code)?.name ?? (isTestCode(code) ? testCodeProductName(code) : `M\u1EABu ${code}`),
      status: "testing",
      origin: "auto"
      // rnd.products.origin chỉ nhận manual / auto (products_origin_check) — mã test nhận ra qua dạng mã (isTestCode), không qua origin
    })), { onConflict: "code", ignoreDuplicates: true });
    if (error) throw new Error(`${error.message} (m\xE3: ${missing3.slice(0, 15).join(", ")}${missing3.length > 15 ? "\u2026" : ""})`);
    const made = await inChunks(missing3, (c) => sb.rnd().from("products").select("id, code, sapo_code, age_override, status, stage, origin, created_at, entry_source").in("code", c));
    for (const p of made) prodByCode.set(p.code, p);
  }
  const rndSamples = [...prodByCode.values()].filter((p) => p.stage && p.entry_source !== "media");
  const sampleFrom = /* @__PURE__ */ new Map();
  if (rndSamples.length) {
    const opts = await getRndOptions();
    const cancelled = flagged(opts.order_status, "cancel"), doneSt = flagged(opts.order_status, "done");
    const { data: ords } = await sb.rnd().from("sample_orders").select("product_id, status, ordered_at, received_at").in("product_id", rndSamples.map((p) => p.id));
    const byP = /* @__PURE__ */ new Map();
    for (const o2 of ords ?? []) if (!cancelled.includes(o2.status)) byP.set(o2.product_id, [...byP.get(o2.product_id) ?? [], o2]);
    for (const [pid, os] of byP) {
      const recv = os.map((o2) => o2.received_at?.slice(0, 10)).filter((x) => !!x).sort()[0];
      const doneOrdered = os.filter((o2) => doneSt.includes(o2.status) || o2.status === "Ho\xE0n th\xE0nh").map((o2) => o2.ordered_at?.slice(0, 10)).filter((x) => !!x).sort()[0];
      sampleFrom.set(pid, recv ?? doneOrdered ?? "9999-12-31");
    }
  }
  const stale = [];
  for (const code of allCodes) {
    const prod = prodByCode.get(code);
    if (!prod) {
      byCode.delete(code);
      continue;
    }
    const base = trafficFrom(prod), made = sampleFrom.get(prod.id);
    const from = base && made ? made > base ? made : base : base;
    if (!from) continue;
    const kept = byCode.get(code).filter((p) => vnDate2(p.published_at) >= from);
    if (kept.length) byCode.set(code, kept);
    else {
      byCode.delete(code);
      stale.push(code);
    }
  }
  if (stale.length) await sb.rnd().from("evaluations").delete().in("code", stale);
  const codes = allCodes.filter((c) => byCode.has(c));
  if (!codes.length) return { evaluated: 0, created: missing3.length };
  const productIds = [...prodByCode.values()].map((p) => p.id);
  const sessionsRaw = (await inChunks(productIds, (c) => sb.rnd().from("test_sessions").select("*").in("product_id", c))).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const sessionOf = /* @__PURE__ */ new Map();
  for (const ss of sessionsRaw ?? []) if (!sessionOf.has(ss.product_id)) sessionOf.set(ss.product_id, ss);
  const sessionIds = [...sessionOf.values()].map((x) => x.id);
  const { data: decided } = sessionIds.length ? await sb.rnd().from("decisions").select("session_id, result, decided_at").in("session_id", sessionIds).order("decided_at", { ascending: false }) : { data: [] };
  const sessionResult = /* @__PURE__ */ new Map();
  for (const d of decided ?? []) if (!sessionResult.has(d.session_id)) sessionResult.set(d.session_id, d.result);
  const salesCodeOf = (code) => (prodByCode.get(code)?.sapo_code ?? code).toUpperCase();
  const firstDate = (code) => vnDate2(byCode.get(code)[0].published_at);
  const earliest = codes.map((c) => shift(firstDate(c), -s.new_lookback_days)).sort()[0];
  const salesCodes = [...new Set(codes.map(salesCodeOf))];
  at("sessions xong");
  const sales = await loadDailySales({ codes: salesCodes, from: earliest, keepWarranty: true, fresh: true });
  const salesByCode = /* @__PURE__ */ new Map();
  for (const r of sales) {
    const l = salesByCode.get(r.code);
    if (l) l.push(r);
    else salesByCode.set(r.code, [r]);
  }
  const salesOf = (c) => salesByCode.get(c) ?? [];
  const recentFrom = shift(today2, -(s.window_days - 1));
  at(`sales ${sales.length}`);
  const recentViews = await codeViewsInRange(posts, recentFrom, today2);
  const WIN_RANK = { win: 4, win_traffic: 3, win_sp: 3, testing: 1, fail: 0 };
  const sell = (await loadSpuRules()).win.traffic;
  const sellRule = [{ metric: "views", op: ">=", value: sell.views }];
  const recentFromSell = shift(today2, -(sell.days - 1));
  at("views1");
  const recentViewsSell = await codeViewsInRange(posts, recentFromSell, today2);
  at(`loop ${codes.length}`);
  const rows = [];
  for (const code of codes) {
    const product3 = prodByCode.get(code);
    const D = firstDate(code);
    const session = sessionOf.get(product3.id);
    const wStart = session?.start_date ?? D;
    const wEnd = session?.end_date ?? shift(D, s.window_days - 1);
    const windowOver = today2 > wEnd || session?.status === "ended";
    const totalDays = daysIncl(wStart, wEnd);
    const elapsed = Math.max(0, Math.min(daysIncl(wStart, today2), totalDays));
    const inWin = byCode.get(code).filter((p) => {
      const d = vnDate2(p.published_at);
      return d >= wStart && d <= wEnd && (session?.sales_scope !== "pages" || session.page_ids.includes(p.channel_id));
    });
    const traffic = inWin.reduce((t, p) => ({
      views: t.views + Number(p.views),
      viewers: t.viewers + Number(p.viewers),
      reactions: t.reactions + Number(p.reactions),
      clicks: t.clicks + Number(p.clicks)
    }), { views: 0, viewers: 0, reactions: 0, clicks: 0 });
    const sc = salesCodeOf(code);
    const inScope = (r) => !session || session.sales_scope === "all" ? r.channel !== "bao_hanh" : session.sales_scope === "pages" ? session.page_ids.includes(r.page_id) : session.channels.includes(r.channel);
    const winSales = salesOf(sc).filter((r) => r.date >= wStart && r.date <= wEnd && inScope(r));
    const qty = winSales.reduce((t, r) => t + r.qty_sold - r.qty_returned, 0);
    const m = buildMetrics({ ...traffic, qty_net: qty, posts: inWin.length, videos: inWin.filter((p) => p.kind === "video" || p.kind === "reel").length });
    const isTest = !!session || isTestCode(code) || !!product3.stage && product3.stage !== "p6";
    const sellStart = D, sellEnd = shift(D, sell.days - 1);
    const sellPosts = isTest ? [] : byCode.get(code).filter((p) => {
      const d = vnDate2(p.published_at);
      return d >= sellStart && d <= sellEnd;
    });
    const sellFirst = sellPosts.reduce((t, p) => ({ views: t.views + Number(p.views), viewers: t.viewers + Number(p.viewers), reactions: t.reactions + Number(p.reactions), clicks: t.clicks + Number(p.clicks) }), { views: 0, viewers: 0, reactions: 0, clicks: 0 });
    const sellQty = isTest ? 0 : salesOf(sc).filter((r) => r.date >= sellStart && r.date <= sellEnd && r.channel !== "bao_hanh").reduce((t, r) => t + r.qty_sold - r.qty_returned, 0);
    const mSell = buildMetrics({ ...sellFirst, qty_net: sellQty, posts: sellPosts.length, videos: sellPosts.filter((p) => p.kind === "video" || p.kind === "reel").length });
    const enough = (k) => elapsed >= k.min_days && traffic.views >= k.min_views;
    const trafficMatch = isTest ? trafficKpi.match : "all";
    const trafficEnough = isTest ? enough(trafficKpi) : elapsed >= sell.days;
    const salesChecks = checkRules(salesKpi.rules, m), trafficChecks = isTest ? checkRules(trafficKpi.rules, m) : checkRules(sellRule, mSell);
    const salesPass = rulesPass(salesChecks, salesKpi.match) && traffic.views >= salesKpi.min_views;
    const trafficPass = rulesPass(trafficChecks, trafficMatch);
    let result = session && sessionResult.get(session.id) || decideAuto(salesPass, trafficPass, windowOver);
    let checks = [{ group: "sales", items: salesChecks }, { group: "traffic", items: trafficChecks }];
    let shownM = m, shownSalesChecks = salesChecks, shownSalesPass = salesPass;
    let shownTrafficChecks = trafficChecks;
    let winInfo = { kind: "first", from: wStart, to: wEnd };
    let recentUnknown = 0;
    if (!isTest && !salesPass && trafficPass) {
      shownM = mSell;
      winInfo = { kind: "first", from: sellStart, to: sellEnd };
    }
    if (!session) {
      const rg = recentViews.get(code) ?? emptyTotals();
      recentUnknown = rg.unknown;
      const rs = salesOf(sc).filter((r) => r.date >= recentFrom && r.date <= today2 && r.channel !== "bao_hanh");
      const rm = buildMetrics({
        views: rg.views,
        viewers: rg.viewers,
        reactions: rg.reactions,
        clicks: rg.clicks,
        posts: rg.posts,
        videos: rg.videos,
        qty_net: rs.reduce((t, r) => t + r.qty_sold - r.qty_returned, 0)
      });
      const rg3 = recentViewsSell.get(code) ?? emptyTotals();
      const rm3 = buildMetrics({
        views: rg3.views,
        viewers: rg3.viewers,
        reactions: rg3.reactions,
        clicks: rg3.clicks,
        posts: rg3.posts,
        videos: rg3.videos,
        qty_net: salesOf(sc).filter((r) => r.date >= recentFromSell && r.date <= today2 && r.channel !== "bao_hanh").reduce((t, r) => t + r.qty_sold - r.qty_returned, 0)
      });
      const rSalesChecks = checkRules(salesKpi.rules, rm), rTrafficChecks = isTest ? checkRules(trafficKpi.rules, rm) : checkRules(sellRule, rm3);
      const rSalesPass = rulesPass(rSalesChecks, salesKpi.match) && rg.views >= salesKpi.min_views;
      const rTrafficPass = rulesPass(rTrafficChecks, trafficMatch);
      if (rSalesPass || rTrafficPass) {
        const rResult = decideAuto(rSalesPass, rTrafficPass, true);
        if (WIN_RANK[rResult] > WIN_RANK[result]) {
          const byTraffic = !isTest && !rSalesPass;
          result = rResult;
          shownM = byTraffic ? rm3 : rm;
          shownSalesChecks = rSalesChecks;
          shownTrafficChecks = rTrafficChecks;
          shownSalesPass = rSalesPass;
          checks = [{ group: "sales", items: rSalesChecks }, { group: "traffic", items: rTrafficChecks }];
          winInfo = { kind: "recent", from: byTraffic ? recentFromSell : recentFrom, to: today2 };
        }
      }
    }
    const lookFrom = shift(D, -s.new_lookback_days);
    const before = salesOf(sc).filter((r) => r.date >= lookFrom && r.date < D && r.channel !== "bao_hanh").reduce((t, r) => t + r.qty_sold - r.qty_returned, 0);
    const firstSeen = cat.get(sc)?.first_seen_at ? vnDate2(cat.get(sc).first_seen_at) : null;
    let age, ageReason, ageReliable = true;
    if (product3.age_override) {
      age = product3.age_override;
      ageReason = "override";
    } else if (isTestCode(code) || product3.origin === "media") {
      age = "new";
      ageReason = "media_test";
    } else if (product3.stage || product3.origin === "manual") {
      age = "new";
      ageReason = "rnd";
    } else if (before > s.new_max_qty) {
      age = "old";
      ageReason = before >= s.old_hot_qty ? "old_hot" : "old_slow";
    } else if (firstSeen && firstSeen < shift(D, -s.new_catalog_days)) {
      age = "old";
      ageReason = "old_catalog";
    } else if (!firstSeen || firstSeen > D) {
      age = "new";
      ageReason = "not_in_sapo";
    } else if (firstSeen >= s.catalog_trusted_from && firstSeen >= shift(D, -s.new_catalog_days)) {
      age = "new";
      ageReason = "new_listing";
    } else if (before <= s.new_max_qty) {
      age = "new";
      ageReason = "no_sales";
      ageReliable = lookFrom >= s.history_trusted_from;
    } else {
      age = "old";
      ageReason = before >= s.old_hot_qty ? "old_hot" : "old_slow";
    }
    let forecast = null;
    if (!windowOver && elapsed > 0 && winInfo.kind === "first") {
      const k = totalDays / elapsed;
      const pm = buildMetrics({
        ...traffic,
        views: traffic.views * k,
        viewers: traffic.viewers * k,
        reactions: traffic.reactions * k,
        clicks: traffic.clicks * k,
        qty_net: qty * k,
        posts: m.posts,
        videos: m.videos
      });
      const pSales = rulesPass(checkRules(salesKpi.rules, pm), salesKpi.match) && pm.views >= salesKpi.min_views;
      const pTraffic = isTest ? rulesPass(checkRules(trafficKpi.rules, pm), trafficKpi.match) : (elapsed < sell.days ? sellFirst.views * sell.days / Math.max(elapsed, 1) : sellFirst.views) >= sell.views;
      forecast = {
        views: Math.round(pm.views),
        viewers: Math.round(pm.viewers),
        qty_net: Math.round(pm.qty_net),
        predicted: decideAuto(pSales, pTraffic, true),
        days_left: totalDays - elapsed
      };
    }
    const videoSource = winInfo.kind === "recent" ? byCode.get(code).filter((p) => vnDate2(p.published_at) >= recentFrom) : inWin;
    const videos = videoSource.map((p) => ({
      id: p.id,
      channel_id: p.channel_id,
      date: vnDate2(p.published_at),
      url: null,
      thumb: null,
      views: Number(p.views),
      viewers: Number(p.viewers),
      ctr: Number(p.views) > 0 ? Number(p.clicks) / Number(p.views) * 100 : null
    })).sort((a, b) => b.views - a.views);
    rows.push({
      code,
      product_id: product3.id,
      first_post_date: D,
      window_end: wEnd,
      days_elapsed: elapsed,
      age,
      age_reason: ageReason,
      age_reliable: ageReliable,
      source: session ? "session" : "auto",
      session_id: session?.id ?? null,
      result,
      // Điều kiện bán đã đạt nhưng chưa đủ lượt xem tối thiểu → "chưa đủ dữ liệu", không phải "đạt"
      sales_status: shownSalesPass ? "pass" : rulesPass(shownSalesChecks, salesKpi.match) ? "not_enough" : groupStatus(shownSalesChecks, salesKpi.match, enough(salesKpi)),
      traffic_status: groupStatus(shownTrafficChecks, trafficMatch, trafficEnough),
      // window = cửa sổ tạo ra kết quả; first = số liệu cửa sổ đầu (để so sánh); recent_unknown = số bài cũ chưa đủ lịch sử ảnh chụp
      metrics: { ...shownM, window: winInfo, first: { views: m.views, qty_net: m.qty_net }, recent_unknown: recentUnknown },
      checks,
      forecast,
      videos,
      evaluated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (!session && product3.status !== (windowOver ? "ended" : "testing")) {
      await sb.rnd().from("products").update({ status: windowOver ? "ended" : "testing" }).eq("id", product3.id);
    }
  }
  {
    const shown = /* @__PURE__ */ new Map();
    for (const r of rows) for (const v of r.videos) {
      const l = shown.get(v.id);
      if (l) l.push(v);
      else shown.set(v.id, [v]);
    }
    const urls = await inChunks([...shown.keys()], (c) => sb.social().from("posts").select("id, permalink_url, thumbnail_url").in("id", c), 100);
    for (const u of urls) for (const v of shown.get(u.id) ?? []) {
      v.url = u.permalink_url ?? null;
      v.thumb = u.thumbnail_url ?? null;
    }
    at(`url ${shown.size}`);
  }
  at(`upsert ${rows.length}`);
  const pending = rows;
  for (let i = 0; i < pending.length; i += 100) {
    const { error } = await withRetry(() => sb.rnd().from("evaluations").upsert(pending.slice(i, i + 100)));
    if (error) throw error;
  }
  at("advance");
  await advanceToWin(rows);
  return { evaluated: rows.length, created: missing3.length };
}
async function advanceToWin(results) {
  const winCodes = results.filter((r) => r.result === "win" || r.result === "win_traffic");
  if (!winCodes.length) return;
  const { data, error } = await sb.rnd().from("products").select("id, code").in("code", winCodes.map((r) => r.code)).eq("stage", "p4").is("killed_at", null).or("entry_source.is.null,entry_source.neq.media");
  if (error || !data?.length) return;
  const at = (/* @__PURE__ */ new Date()).toISOString();
  await sb.rnd().from("products").update({ stage: "p5", stage_at: at }).in("id", data.map((p) => p.id));
  await sb.rnd().from("product_events").insert(data.map((p) => ({
    product_id: p.id,
    actor_id: null,
    action: "stage_changed",
    changes: { stage: ["p4", "p5"], note: [null, `T\u1EF1 \u0111\u1ED9ng: h\u1EC7 th\u1ED1ng \u0111\xE1nh gi\xE1 ${winCodes.find((r) => r.code === p.code)?.result === "win" ? "WIN" : "WIN TRAFFIC"}`] }
  })));
}
var DAY8, vnDate2, shift, daysIncl;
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
    DAY8 = 864e5;
    vnDate2 = (iso) => VN_DAY_FMT.format(new Date(iso));
    shift = (d, n) => new Date(Date.parse(d) + n * DAY8).toISOString().slice(0, 10);
    daysIncl = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY8) + 1;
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
      daysLeft: Number.isFinite(exp) ? Math.floor((exp * 1e3 - Date.now()) / DAY_MS4) : null,
      scopes,
      missing: REQUIRED_SCOPES.filter((s) => !scopes.includes(s))
    };
  } catch (e) {
    return { ...base, valid: false, error: e instanceof Error ? e.message : String(e) };
  }
}
var TOKEN_LABELS, REQUIRED_SCOPES, DAY_MS4, cachedStatuses;
var init_token = __esm({
  "src/lib/meta/token.ts"() {
    "use strict";
    init_server_only();
    init_next_cache();
    init_graph();
    init_cache_tags();
    TOKEN_LABELS = { system: "Ng\u01B0\u1EDDi d\xF9ng h\u1EC7 th\u1ED1ng", user: "Token c\xE1 nh\xE2n" };
    REQUIRED_SCOPES = ["pages_show_list", "pages_read_engagement", "read_insights", "pages_read_user_content"];
    DAY_MS4 = 864e5;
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

// src/lib/rnd-workspace-types.ts
var RND_CHANNEL;
var init_rnd_workspace_types = __esm({
  "src/lib/rnd-workspace-types.ts"() {
    "use strict";
    RND_CHANNEL = "rnd-changes";
  }
});

// src/lib/rnd-ping.ts
function pingRnd() {
  const send = async () => {
    try {
      const r = await supabaseAdmin().channel(RND_CHANNEL).httpSend("changed", { at: Date.now() });
      if (!r.success) console.error("pingRnd:", r.error);
    } catch (e) {
      console.error("pingRnd:", e);
    }
  };
  try {
    after(send);
  } catch {
    void send();
  }
}
var init_rnd_ping = __esm({
  "src/lib/rnd-ping.ts"() {
    "use strict";
    init_server_only();
    init_next_server();
    init_admin();
    init_rnd_workspace_types();
  }
});

// src/lib/rnd-code-stats.ts
async function runBatch(batch) {
  const call3 = () => sb.social().rpc("rnd_code_stats", { p_items: batch });
  const res = batch.length === 1 ? await withRetry(call3) : await call3();
  if (!res.error) return res.data ?? [];
  if (isMissing2(res.error)) throw new MissingFunction();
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
var BATCH, PARALLEL2, MissingFunction, isMissing2, msg;
var init_rnd_code_stats = __esm({
  "src/lib/rnd-code-stats.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_paging();
    BATCH = 30;
    PARALLEL2 = 3;
    MissingFunction = class extends Error {
    };
    isMissing2 = (e) => {
      const x = e;
      return x?.code === "42883" || x?.code === "PGRST202" || /could not find the function/i.test(x?.message ?? "");
    };
    msg = (e) => e && typeof e === "object" && "message" in e ? String(e.message) : String(e);
  }
});

// src/lib/rnd-constants.ts
var RND_STATUS, RND_FIELDS, RND_BUCKET;
var init_rnd_constants = __esm({
  "src/lib/rnd-constants.ts"() {
    "use strict";
    RND_STATUS = {
      researching: "\u0110ang nghi\xEAn c\u1EE9u",
      testing: "\u0110ang test",
      ended: "K\u1EBFt th\xFAc test"
    };
    RND_FIELDS = ["code", "sapo_code", "name", "line", "category", "material", "stone", "size", "description", "source_url", "status"];
    RND_BUCKET = "rnd-images";
  }
});

// src/lib/media.ts
function newImagePath(prefix, fileName) {
  const ext = (fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  return `${prefix}${cloudinaryOn() ? "cld-" : ""}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}
async function createUploadTicket(path) {
  if (isCld(path)) {
    const c = cfg();
    const params = { public_id: publicId(path), type: "authenticated", timestamp: Math.round(Date.now() / 1e3) };
    const signature = import_cloudinary.v2.utils.api_sign_request(params, c.api_secret);
    return { provider: "cloudinary", path, url: `https://api.cloudinary.com/v1_1/${c.cloud_name}/image/upload`, fields: { ...params, api_key: c.api_key, signature } };
  }
  const { data, error } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUploadUrl(path);
  if (error) throw new Error(error.message);
  return { provider: "supabase", path: data.path, token: data.token };
}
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
async function removeFiles(paths) {
  const cld = paths.filter(isCld), legacy = paths.filter((p) => !isCld(p));
  if (legacy.length) await supabaseAdmin().storage.from(RND_BUCKET).remove(legacy);
  if (cld.length) {
    cfg();
    await import_cloudinary.v2.api.delete_resources(cld.map(publicId), { type: "authenticated", resource_type: "image", invalidate: true });
  }
}
var import_cloudinary, cloudinaryOn, isCld, cfg, extOf, publicId, deliverExt;
var init_media = __esm({
  "src/lib/media.ts"() {
    "use strict";
    init_server_only();
    import_cloudinary = require("cloudinary");
    init_admin();
    init_rnd_constants();
    cloudinaryOn = () => !!process.env.CLOUDINARY_URL;
    isCld = (path) => /(^|\/)cld-[^/]*$/.test(path);
    cfg = () => {
      import_cloudinary.v2.config({ secure: true });
      return import_cloudinary.v2.config();
    };
    extOf = (path) => (path.match(/\.([a-z0-9]+)$/i)?.[1] ?? "jpg").toLowerCase();
    publicId = (path) => path.replace(/\.[^./]+$/, "");
    deliverExt = (path) => {
      const e = extOf(path);
      return e === "heic" || e === "heif" ? "jpg" : e;
    };
  }
});

// src/lib/rnd.ts
async function signImages(paths) {
  if (!paths.length) return {};
  const now4 = Date.now();
  const out = {};
  const missing3 = [];
  for (const p of paths) {
    const c = signedCache.get(p);
    if (c && now4 - c.at < REUSE_MS) out[p] = c.url;
    else missing3.push(p);
  }
  for (const p of missing3.filter(isCld)) out[p] = cloudinaryUrl(p);
  const legacy = missing3.filter((p) => !isCld(p));
  if (legacy.length) {
    const { data, error } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrls(legacy, SIGN_TTL);
    if (error) {
      console.error("signImages:", error.message);
      return out;
    }
    for (const d of data) if (d.path && d.signedUrl) {
      out[d.path] = d.signedUrl;
      signedCache.set(d.path, { url: d.signedUrl, at: now4 });
    }
    if (signedCache.size > 2e4) {
      for (const [k, v] of signedCache) if (now4 - v.at >= REUSE_MS) signedCache.delete(k);
    }
  }
  return out;
}
async function signThumbs(paths) {
  const now4 = Date.now();
  const out = {};
  const missing3 = [];
  for (const p of paths) {
    if (isCld(p)) {
      out[p] = cloudinaryUrl(p, true);
      continue;
    }
    const c = thumbCache.get(p);
    if (c && now4 - c.at < REUSE_MS) out[p] = c.url;
    else missing3.push(p);
  }
  for (let i = 0; i < missing3.length; i += 16) {
    await Promise.all(missing3.slice(i, i + 16).map(async (p) => {
      const url = await sharedThumb(p);
      if (url) {
        out[p] = url;
        thumbCache.set(p, { url, at: now4 });
      }
    }));
  }
  if (thumbCache.size > 2e4) {
    for (const [k, v] of thumbCache) if (now4 - v.at >= REUSE_MS) thumbCache.delete(k);
  }
  return out;
}
async function getCardStats(input) {
  const out = {};
  const products = input.filter((p) => !!p.code);
  if (!products.length) return out;
  const today2 = vnToday();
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
  const from = earliest && earliest < shift2(today2, -29) ? earliest : shift2(today2, -29);
  const rows = await loadDailySales({ codes: [...new Set(products.flatMap(salesCodes))], from });
  for (const p of products) {
    const s = out[p.code], mine = salesCodes(p);
    const add = (date, qty) => {
      if (s.since && date >= s.since) s.qtyNet += qty;
      const idx = 29 - Math.round((Date.parse(today2) - Date.parse(date)) / DAY_MS5);
      if (idx >= 0 && idx < 30) s.daily[idx] += qty;
    };
    for (const r of rows) {
      if (!mine.includes(r.code)) continue;
      add(r.date, r.qty_sold - r.qty_returned);
    }
    s.days = s.since ? Math.round((Date.parse(today2) - Date.parse(s.since)) / DAY_MS5) + 1 : null;
    s.ctr = s.views > 0 ? s.clicks / s.views * 100 : null;
    s.conversion = s.viewers > 0 ? s.qtyNet / s.viewers * 100 : null;
    const last7 = s.daily.slice(23).reduce((a, b) => a + b, 0), prev7 = s.daily.slice(16, 23).reduce((a, b) => a + b, 0);
    s.trendPct = prev7 > 0 ? (last7 - prev7) / prev7 * 100 : last7 > 0 ? null : 0;
  }
  return out;
}
var SIGN_TTL, REUSE_MS, signedCache, THUMB, thumbCache, sharedThumb, DAY_MS5, vnToday, shift2;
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
    signedCache = /* @__PURE__ */ new Map();
    THUMB = { width: 360, height: 360, resize: "cover", quality: 70 };
    thumbCache = /* @__PURE__ */ new Map();
    sharedThumb = unstable_cache(async (path) => {
      const { data } = await supabaseAdmin().storage.from(RND_BUCKET).createSignedUrl(path, SIGN_TTL, { transform: THUMB });
      return data?.signedUrl ?? null;
    }, ["rnd-thumb-v1"], { revalidate: REUSE_MS / 1e3 });
    DAY_MS5 = 864e5;
    vnToday = () => VN_DAY_FMT.format(/* @__PURE__ */ new Date());
    shift2 = (d, n) => new Date(Date.parse(d) + n * DAY_MS5).toISOString().slice(0, 10);
  }
});

// src/lib/rnd-metrics.ts
async function refreshProductMetrics() {
  const products = await fetchAll((a, b) => sb.rnd().from("products").select("id, code, sapo_code, stage, created_at").not("code", "is", null).order("id").range(a, b));
  if (!products.length) return "kh\xF4ng c\xF3 m\u1EABu n\xE0o c\xF3 m\xE3";
  const stats = await getCardStats(products);
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const rows = products.flatMap((p) => {
    const s = stats[p.code];
    return s ? [{
      product_id: p.id,
      code: p.code,
      since: s.since,
      posts: s.posts,
      videos: s.videos,
      views: s.views,
      viewers: s.viewers,
      reactions: s.reactions,
      clicks: s.clicks,
      qty_net: s.qtyNet,
      daily_qty: s.daily,
      refreshed_at: now4
    }] : [];
  });
  if (!rows.length) return "0 m\u1EABu c\xF3 s\u1ED1 li\u1EC7u";
  const { error: e2 } = await sb.rnd().from("product_metrics").upsert(rows, { onConflict: "product_id" });
  if (e2) {
    if (e2.code === "42P01" || e2.code === "PGRST205") return "b\u1ECF qua (ch\u01B0a ch\u1EA1y migration 031)";
    throw e2;
  }
  return `${rows.length} m\u1EABu`;
}
var init_rnd_metrics = __esm({
  "src/lib/rnd-metrics.ts"() {
    "use strict";
    init_admin();
    init_rnd();
  }
});

// src/lib/sales-api.ts
async function get(path, params) {
  const url = new URL(`${process.env.SALES_API_URL.replace(/\/+$/, "")}/${path}`);
  for (const [k, v] of Object.entries(params)) if (v !== null) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { Accept: "application/json", ...process.env.SALES_API_KEY ? { Authorization: `Bearer ${process.env.SALES_API_KEY}` } : {} },
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`Sales API ${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  const body = await res.json();
  if (!Array.isArray(body)) throw new Error(`Sales API ${path}: ph\u1EA3n h\u1ED3i kh\xF4ng ph\u1EA3i m\u1EA3ng JSON`);
  return body;
}
async function fetchApiCatalog() {
  const out = [];
  for (let offset = 0; ; offset += 1e3) {
    const rows = await get("catalog", { offset, limit: 1e3 });
    out.push(...rows);
    if (rows.length < 1e3) return out;
  }
}
var salesApiEnabled;
var init_sales_api = __esm({
  "src/lib/sales-api.ts"() {
    "use strict";
    init_server_only();
    salesApiEnabled = () => !!process.env.SALES_API_URL;
  }
});

// src/lib/tiktok/api.ts
async function tokenRequest(body) {
  const res = await fetch(`${API}/oauth/token/`, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Cache-Control": "no-cache" },
    body: new URLSearchParams({ client_key: process.env.TIKTOK_CLIENT_KEY, client_secret: process.env.TIKTOK_CLIENT_SECRET, ...body })
  });
  const json = await res.json();
  if (json.error || !json.access_token) throw new TikTokError(String(json.error ?? res.status), json.error_description ?? "kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c token");
  return json;
}
async function call(path, token, init) {
  const res = await fetch(`${API}${path}`, {
    cache: "no-store",
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init?.headers ?? {} }
  });
  const json = await res.json();
  if (json.error && json.error.code !== "ok") throw new TikTokError(json.error.code, json.error.message);
  return json.data;
}
async function getUser(token) {
  const d = await call("/user/info/?fields=open_id,display_name,avatar_url,follower_count,likes_count,video_count", token);
  return d.user;
}
async function listVideos(token, sinceSec, maxPages = 10) {
  const out = [];
  let cursor;
  for (let page = 0; page < maxPages; page++) {
    const d = await call(`/video/list/?fields=${VIDEO_FIELDS}`, token, {
      method: "POST",
      body: JSON.stringify({ max_count: 20, ...cursor !== void 0 ? { cursor } : {} })
    });
    const vids = d.videos ?? [];
    out.push(...vids.filter((v) => v.create_time >= sinceSec));
    if (!d.has_more || !vids.length || vids[vids.length - 1].create_time < sinceSec) break;
    cursor = d.cursor;
  }
  return out;
}
var API, TikTokError, refreshToken, VIDEO_FIELDS;
var init_api = __esm({
  "src/lib/tiktok/api.ts"() {
    "use strict";
    init_server_only();
    API = "https://open.tiktokapis.com/v2";
    TikTokError = class extends Error {
      constructor(code, message) {
        super(`TikTok ${code}: ${message}`);
        this.code = code;
      }
    };
    refreshToken = (refresh3) => tokenRequest({ grant_type: "refresh_token", refresh_token: refresh3 });
    VIDEO_FIELDS = "id,create_time,title,video_description,cover_image_url,share_url,like_count,comment_count,share_count,view_count";
  }
});

// src/lib/tiktok/delta.ts
function dailyDelta(prev, now4, nowMs) {
  const d = { views: 0, engagements: 0 };
  for (const v of now4) {
    const old = prev.get(v.id);
    if (old) {
      d.views += Math.max(0, v.views - old.views);
      d.engagements += Math.max(0, v.reactions - old.reactions) + Math.max(0, v.comments - old.comments) + Math.max(0, v.shares - old.shares);
    } else if (nowMs - v.createdSec * 1e3 <= FRESH_HOURS * 36e5) {
      d.views += v.views;
      d.engagements += v.reactions + v.comments + v.shares;
    }
  }
  return d;
}
function followDelta(prev, cur) {
  if (prev === null || prev === void 0 || cur === void 0) return { gained: 0, lost: 0 };
  return { gained: Math.max(0, cur - prev), lost: Math.max(0, prev - cur) };
}
var FRESH_HOURS;
var init_delta = __esm({
  "src/lib/tiktok/delta.ts"() {
    "use strict";
    FRESH_HOURS = 48;
  }
});

// src/lib/sync/tiktok.ts
async function activeTikTok() {
  const [{ data: ch, error }, { data: toks, error: tErr }] = await Promise.all([
    sb.social().from("channels").select("id, platform, name, last_synced_at").eq("is_active", true).eq("platform", "tiktok"),
    sb.social().rpc("tiktok_tokens")
  ]);
  if (error || tErr) return [];
  const tokenOf = new Map(toks.map((t) => [t.channel_id, t]));
  return (ch ?? []).filter((c) => tokenOf.has(c.id)).map((c) => ({ ...c, token: tokenOf.get(c.id) }));
}
async function freshAccess(ch) {
  const t = ch.token;
  if (Date.parse(t.refresh_expires_at) < Date.now()) throw new Error("Refresh token TikTok \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 ch\u1EE7 t\xE0i kho\u1EA3n c\u1EA7n k\u1EBFt n\u1ED1i l\u1EA1i");
  if (Date.parse(t.access_expires_at) - Date.now() > 30 * 6e4) return t.access_token;
  const n = await refreshToken(t.refresh_token);
  const { error } = await sb.social().rpc("save_tiktok_token", {
    p_channel_id: ch.id,
    p_open_id: n.open_id ?? t.open_id,
    p_access: n.access_token,
    p_refresh: n.refresh_token ?? t.refresh_token,
    p_access_exp: new Date(Date.now() + n.expires_in * 1e3).toISOString(),
    p_refresh_exp: new Date(Date.now() + (n.refresh_expires_in ?? 365 * 86400) * 1e3).toISOString(),
    p_scope: n.scope ?? t.scope
  });
  if (error) throw error;
  return n.access_token;
}
async function syncTikTokChannel(ch, postDays, extractHashtags2) {
  const access = await freshAccess(ch);
  const nowMs = Date.now();
  const { count: have } = await sb.social().from("posts").select("*", { count: "exact", head: true }).eq("channel_id", ch.id);
  const sinceSec = Math.floor((nowMs - (have ? postDays : Math.max(postDays, 90)) * DAY_MS6) / 1e3);
  const [user, videos, { data: prevCh }] = await Promise.all([
    getUser(access),
    listVideos(access, sinceSec),
    sb.social().from("channels").select("followers_count").eq("id", ch.id).maybeSingle()
  ]);
  const ids = videos.map((v) => `tt:${v.id}`);
  const prev = /* @__PURE__ */ new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await sb.social().from("posts").select("id, views, reactions, comments, shares").in("id", ids.slice(i, i + 100));
    for (const r of data ?? []) prev.set(r.id, { views: Number(r.views), reactions: Number(r.reactions), comments: Number(r.comments ?? 0), shares: Number(r.shares ?? 0) });
  }
  const now4 = videos.map((v) => ({ id: `tt:${v.id}`, createdSec: v.create_time, views: v.view_count ?? 0, reactions: v.like_count ?? 0, comments: v.comment_count ?? 0, shares: v.share_count ?? 0 }));
  const delta = dailyDelta(prev, now4, nowMs);
  const fol = followDelta(prevCh?.followers_count, user.follower_count);
  if (videos.length) {
    const stamp = (/* @__PURE__ */ new Date()).toISOString();
    const rows = videos.map((v) => {
      const text2 = v.video_description || v.title || null;
      return {
        id: `tt:${v.id}`,
        channel_id: ch.id,
        platform: "tiktok",
        published_at: new Date(v.create_time * 1e3).toISOString(),
        kind: "video",
        message: text2,
        permalink_url: v.share_url ?? null,
        thumbnail_url: v.cover_image_url ?? null,
        hashtags: extractHashtags2(text2),
        views: v.view_count ?? 0,
        viewers: 0,
        reactions: v.like_count ?? 0,
        comments: v.comment_count ?? 0,
        shares: v.share_count ?? 0,
        clicks: 0,
        video_views: v.view_count ?? 0,
        stats_at: stamp
      };
    });
    const { error } = await sb.social().from("posts").upsert(rows);
    if (error) throw error;
    await snapshotPosts(rows);
  }
  const today2 = vnDay6(nowMs);
  if (delta.views || delta.engagements || fol.gained || fol.lost) {
    const { data: cur } = await sb.social().from("channel_daily").select("*").eq("channel_id", ch.id).eq("date", today2).maybeSingle();
    const { error } = await sb.social().from("channel_daily").upsert({
      channel_id: ch.id,
      date: today2,
      views: Number(cur?.views ?? 0) + delta.views,
      video_views: Number(cur?.video_views ?? 0) + delta.views,
      engagements: Number(cur?.engagements ?? 0) + delta.engagements,
      new_follows: Number(cur?.new_follows ?? 0) + fol.gained,
      unfollows: Number(cur?.unfollows ?? 0) + fol.lost,
      viewers: Number(cur?.viewers ?? 0),
      page_views: Number(cur?.page_views ?? 0),
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (error) throw error;
  } else {
    await sb.social().from("channel_daily").upsert({ channel_id: ch.id, date: today2 }, { ignoreDuplicates: true });
  }
  await sb.social().from("channels").update({
    followers_count: user.follower_count ?? null,
    ...user.display_name ? { name: user.display_name } : {},
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  }).eq("id", ch.id);
  return { posts: videos.length, newViews: delta.views };
}
var DAY_MS6, vnDay6;
var init_tiktok = __esm({
  "src/lib/sync/tiktok.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_api();
    init_delta();
    init_snapshots();
    init_vn_date();
    DAY_MS6 = 864e5;
    vnDay6 = (ms) => VN_DAY_FMT.format(new Date(ms));
  }
});

// src/lib/youtube/api.ts
async function call2(path, params) {
  const key2 = process.env.YOUTUBE_API_KEY;
  if (!key2) throw new Error("Ch\u01B0a c\u1EA5u h\xECnh YOUTUBE_API_KEY");
  const url = new URL(BASE2 + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("key", key2);
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(3e4) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason = json.error?.errors?.[0]?.reason;
    throw new Error(`YouTube API ${res.status}${reason ? ` (${reason})` : ""}: ${json.error?.message ?? "l\u1ED7i kh\xF4ng r\xF5"}`);
  }
  return json;
}
async function channelIdFromPage(url) {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15e3), headers: { "accept-language": "en", "user-agent": "Mozilla/5.0" } });
    const html = await res.text();
    return html.match(/"(?:externalId|channelId)":"(UC[\w-]{20,})"/)?.[1] ?? html.match(/youtube\.com\/channel\/(UC[\w-]{20,})/)?.[1] ?? null;
  } catch {
    return null;
  }
}
async function resolveChannel(input) {
  const raw = input.trim();
  if (!raw) throw new Error("Tr\u1ED1ng");
  let id = null, handle = null;
  const url = raw.match(/youtube\.com\/(?:channel\/(UC[\w-]{20,})|@([^/?#\s]+))/i);
  if (url) {
    if (url[1]) id = url[1];
    else handle = safeDecode(url[2]);
  } else if (/^UC[\w-]{20,}$/.test(raw)) id = raw;
  else handle = safeDecode(raw.replace(/^@/, ""));
  const fetchBy = (q) => call2("/channels", { part: "snippet,statistics,contentDetails", ...q });
  let c = (await fetchBy(id ? { id } : { forHandle: `@${handle}` })).items?.[0];
  if (!c && !id && /^https?:/i.test(raw)) {
    const fromPage = await channelIdFromPage(raw);
    if (fromPage) c = (await fetchBy({ id: fromPage })).items?.[0];
  }
  if (!c) throw new Error(`Kh\xF4ng t\xECm th\u1EA5y k\xEAnh "${raw}" \u2014 th\u1EED d\xE1n ID k\xEAnh (UC\u2026) l\u1EA5y \u1EDF YouTube Studio \u2192 C\xE0i \u0111\u1EB7t \u2192 K\xEAnh \u2192 Th\xF4ng tin n\xE2ng cao`);
  return {
    id: c.id,
    title: c.snippet.title,
    handle: c.snippet.customUrl ?? null,
    uploadsPlaylist: c.contentDetails.relatedPlaylists.uploads,
    subscribers: c.statistics && !c.statistics.hiddenSubscriberCount && c.statistics.subscriberCount ? Number(c.statistics.subscriberCount) : null
  };
}
async function channelSubscribers(channelId) {
  const r = await call2("/channels", { part: "statistics", id: channelId });
  const s = r.items?.[0]?.statistics;
  return s && !s.hiddenSubscriberCount && s.subscriberCount ? Number(s.subscriberCount) : null;
}
async function listUploadIds(playlistId, sinceMs, maxPages = 40) {
  const ids = [];
  let pageToken = "";
  for (let i = 0; i < maxPages; i++) {
    const r = await call2(
      "/playlistItems",
      { part: "contentDetails", playlistId, maxResults: "50", ...pageToken ? { pageToken } : {} }
    );
    for (const it of r.items ?? []) {
      const at = it.contentDetails.videoPublishedAt ? Date.parse(it.contentDetails.videoPublishedAt) : NaN;
      if (Number.isFinite(at) && at < sinceMs) return ids;
      ids.push(it.contentDetails.videoId);
    }
    if (!r.nextPageToken) break;
    pageToken = r.nextPageToken;
  }
  return ids;
}
async function getVideos(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await call2("/videos", { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(",") });
    for (const v of r.items ?? []) {
      const th = v.snippet.thumbnails ?? {};
      out.push({
        id: v.id,
        title: v.snippet.title,
        description: v.snippet.description ?? "",
        tags: v.snippet.tags ?? [],
        publishedAt: v.snippet.publishedAt,
        thumbnail: (th.maxres ?? th.standard ?? th.high ?? th.medium ?? th.default)?.url ?? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        // link YouTube cố định, không hết hạn
        views: Number(v.statistics?.viewCount ?? 0),
        likes: v.statistics?.likeCount !== void 0 ? Number(v.statistics.likeCount) : null,
        comments: v.statistics?.commentCount !== void 0 ? Number(v.statistics.commentCount) : null,
        seconds: durationSec(v.contentDetails?.duration ?? ""),
        liveOrUpcoming: (v.snippet.liveBroadcastContent ?? "none") !== "none"
      });
    }
  }
  return out;
}
var BASE2, youtubeConfigured, safeDecode, uploadsOf, durationSec;
var init_api2 = __esm({
  "src/lib/youtube/api.ts"() {
    "use strict";
    init_server_only();
    BASE2 = "https://www.googleapis.com/youtube/v3";
    youtubeConfigured = () => !!process.env.YOUTUBE_API_KEY;
    safeDecode = (s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    };
    uploadsOf = (channelId) => `UU${channelId.slice(2)}`;
    durationSec = (iso) => {
      const m = iso.match(/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
      return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
    };
  }
});

// src/lib/sync/youtube.ts
async function activeYouTube() {
  if (!youtubeConfigured()) return [];
  const { data, error } = await sb.social().from("channels").select("id, platform, name, last_synced_at").eq("is_active", true).eq("platform", "youtube");
  return error ? [] : data ?? [];
}
async function syncYouTubeChannel(ch, postDays, extractHashtags2) {
  if (!ch.id.startsWith("yt:")) throw new Error("ID k\xEAnh YouTube ph\u1EA3i c\xF3 d\u1EA1ng yt:UC\u2026");
  const channelId = ch.id.slice(3), nowMs = Date.now();
  const { count: have } = await sb.social().from("posts").select("*", { count: "exact", head: true }).eq("channel_id", ch.id);
  const since = nowMs - (have ? postDays : Math.max(postDays, YT_INITIAL_DAYS)) * DAY_MS7;
  const [ids, subs, { data: prevCh }] = await Promise.all([
    listUploadIds(uploadsOf(channelId), since),
    channelSubscribers(channelId),
    sb.social().from("channels").select("followers_count").eq("id", ch.id).maybeSingle()
  ]);
  const videos = (await getVideos(ids)).filter((v) => !v.liveOrUpcoming);
  const keys = videos.map((v) => `yt:${v.id}`);
  const prev = /* @__PURE__ */ new Map();
  for (let i = 0; i < keys.length; i += 100) {
    const { data } = await sb.social().from("posts").select("id, views, reactions, comments, shares").in("id", keys.slice(i, i + 100));
    for (const r of data ?? []) prev.set(r.id, { views: Number(r.views), reactions: Number(r.reactions), comments: Number(r.comments ?? 0), shares: Number(r.shares ?? 0) });
  }
  const now4 = videos.map((v) => ({ id: `yt:${v.id}`, createdSec: Date.parse(v.publishedAt) / 1e3, views: v.views, reactions: v.likes ?? 0, comments: v.comments ?? 0, shares: 0 }));
  const delta = dailyDelta(prev, now4, nowMs);
  const fol = followDelta(prevCh?.followers_count, subs ?? void 0);
  if (videos.length) {
    const stamp = (/* @__PURE__ */ new Date()).toISOString();
    const rows = videos.map((v) => {
      const short = v.seconds > 0 && v.seconds <= 180;
      const tagText = v.tags.map((t) => `#${t.replace(/\s+/g, "")}`).join(" ");
      return {
        id: `yt:${v.id}`,
        channel_id: ch.id,
        platform: "youtube",
        published_at: v.publishedAt,
        kind: short ? "reel" : "video",
        message: v.title,
        permalink_url: short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`,
        thumbnail_url: v.thumbnail,
        hashtags: [.../* @__PURE__ */ new Set([...extractHashtags2(`${v.title}
${v.description}`), ...extractHashtags2(tagText)])],
        views: v.views,
        viewers: 0,
        reactions: v.likes ?? 0,
        comments: v.comments,
        shares: null,
        clicks: 0,
        video_views: v.views,
        stats_at: stamp
      };
    });
    const { error } = await sb.social().from("posts").upsert(rows);
    if (error) throw error;
    await snapshotPosts(rows);
  }
  const today2 = vnDay7(nowMs);
  if (delta.views || delta.engagements || fol.gained || fol.lost) {
    const { data: cur } = await sb.social().from("channel_daily").select("*").eq("channel_id", ch.id).eq("date", today2).maybeSingle();
    const { error } = await sb.social().from("channel_daily").upsert({
      channel_id: ch.id,
      date: today2,
      views: Number(cur?.views ?? 0) + delta.views,
      video_views: Number(cur?.video_views ?? 0) + delta.views,
      engagements: Number(cur?.engagements ?? 0) + delta.engagements,
      new_follows: Number(cur?.new_follows ?? 0) + fol.gained,
      unfollows: Number(cur?.unfollows ?? 0) + fol.lost,
      viewers: Number(cur?.viewers ?? 0),
      page_views: Number(cur?.page_views ?? 0),
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (error) throw error;
  } else {
    await sb.social().from("channel_daily").upsert({ channel_id: ch.id, date: today2 }, { ignoreDuplicates: true });
  }
  await sb.social().from("channels").update({ followers_count: subs ?? null, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", ch.id);
  return { posts: videos.length, newViews: delta.views };
}
var DAY_MS7, vnDay7, YT_INITIAL_DAYS;
var init_youtube = __esm({
  "src/lib/sync/youtube.ts"() {
    "use strict";
    init_server_only();
    init_admin();
    init_api2();
    init_delta();
    init_snapshots();
    init_vn_date();
    DAY_MS7 = 864e5;
    vnDay7 = (ms) => VN_DAY_FMT.format(new Date(ms));
    YT_INITIAL_DAYS = 90;
  }
});

// src/lib/sync/index.ts
var sync_exports = {};
__export(sync_exports, {
  connectTeamPages: () => connectTeamPages,
  extractHashtags: () => extractHashtags,
  retagPosts: () => retagPosts,
  setupChannels: () => setupChannels,
  syncAll: () => syncAll,
  syncEvaluate: () => syncEvaluate
});
function toNumber(v) {
  if (typeof v === "number") return v;
  if (v && typeof v === "object") return Object.values(v).reduce((a, b) => a + b, 0);
  return 0;
}
function extractHashtags(text2) {
  if (!text2) return [];
  const tags = text2.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  return [...new Set(tags.map((t) => t.slice(1).toLowerCase()))];
}
async function log(job, channelId, status, message, startedAt) {
  await sb.core().from("sync_runs").insert({
    job,
    channel_id: channelId,
    status,
    message,
    started_at: startedAt.toISOString(),
    finished_at: (/* @__PURE__ */ new Date()).toISOString()
  });
  bust(TAG.sync);
}
function errMsg(e) {
  return e instanceof Error ? e.message : e?.message ?? JSON.stringify(e);
}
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
async function connectTeamPages(userToken, teamId) {
  const pages = await graphAll("me/accounts", {
    fields: "id,name,access_token,followers_count,instagram_business_account{id,username,name}",
    access_token: userToken
  });
  const ids = pages.flatMap((p) => [p.id, p.instagram_business_account?.id].filter(Boolean));
  const { data: existing, error: eErr } = ids.length ? await sb.social().from("channels").select("id, team_id").in("id", ids) : { data: [], error: null };
  if (eErr) throw eErr;
  const teamOf = new Map((existing ?? []).map((c) => [c.id, c.team_id]));
  const taken = (pageId) => {
    const t = teamOf.get(pageId);
    return !!t && t !== teamId;
  };
  const mine = pages.filter((p) => !taken(p.id));
  const skipped = pages.filter((p) => taken(p.id)).map((p) => ({ name: p.name, teamId: teamOf.get(p.id) }));
  const seen = { token_source: "user", last_seen_at: (/* @__PURE__ */ new Date()).toISOString(), team_id: teamId, is_active: true };
  const fb = mine.map((p) => ({ id: p.id, platform: "facebook", name: p.name, followers_count: p.followers_count ?? null, ...seen }));
  const ig = mine.filter((p) => p.instagram_business_account).map((p) => ({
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
  if (fb.length) await upsert(fb);
  if (ig.length) await upsert(ig);
  for (const p of mine) {
    const { error: tErr } = await sb.social().rpc("save_channel_token", { p_channel_id: p.id, p_token: p.access_token });
    if (tErr) throw tErr;
    if (p.instagram_business_account) await sb.social().rpc("save_channel_token", { p_channel_id: p.instagram_business_account.id, p_token: p.access_token });
  }
  bust(TAG.channels);
  return { connected: [...fb, ...ig].map(({ platform, name }) => ({ platform, name })), skipped };
}
async function activeChannels(platform) {
  const channelsQ = async (cols) => sb.social().from("channels").select(cols).eq("is_active", true).eq("platform", platform);
  let res = await channelsQ("id, platform, name, last_synced_at");
  if (res.error?.code === "42703" || res.error?.code === "PGRST204") res = await channelsQ("id, platform, name");
  const { data: tokens, error: tErr } = await sb.social().rpc("channel_tokens");
  if (res.error) throw res.error;
  if (tErr) throw tErr;
  const tokenOf = new Map(tokens.map((t) => [t.channel_id, t.access_token]));
  return (res.data ?? []).filter((c) => tokenOf.has(c.id)).map((c) => ({ ...c, access_token: tokenOf.get(c.id) }));
}
async function syncChannelDaily(ch, days) {
  const until = /* @__PURE__ */ new Date();
  const byDate = /* @__PURE__ */ new Map();
  const metrics = Object.keys(PAGE_DAILY_COLUMNS);
  for (let offset = 0; offset < days; offset += MAX_RANGE_DAYS) {
    const chunkUntil = new Date(until.getTime() - offset * DAY_MS8);
    const chunkSince = new Date(chunkUntil.getTime() - Math.min(MAX_RANGE_DAYS, days - offset) * DAY_MS8);
    const res = await graph(`${ch.id}/insights`, {
      metric: metrics.join(","),
      period: "day",
      since: isoDate(chunkSince),
      until: isoDate(chunkUntil),
      access_token: ch.access_token
    });
    for (const m of res.data) {
      const col = PAGE_DAILY_COLUMNS[m.name];
      if (!col) continue;
      for (const v of m.values ?? []) {
        const date = metricDate(v.end_time);
        const row = byDate.get(date) ?? { channel_id: ch.id, date };
        row[col] = toNumber(v.value);
        byDate.set(date, row);
      }
    }
  }
  const rows = [...byDate.values()];
  for (let i = 0; i < rows.length; i += 1e3) {
    const { error } = await sb.social().from("channel_daily").upsert(rows.slice(i, i + 1e3));
    if (error) throw error;
  }
  return rows.length;
}
async function syncPosts(ch, days) {
  const since = Math.floor((Date.now() - days * DAY_MS8) / 1e3);
  const base = "id,message,created_time,status_type,permalink_url,full_picture";
  const fetchPosts = async (fields) => {
    for (const limit of ["100", "25", "10"]) {
      try {
        return await graphAll(`${ch.id}/published_posts`, { fields, since: String(since), limit, access_token: ch.access_token }, 100);
      } catch (e) {
        if (!(e instanceof GraphError) || e.code !== 1 || limit === "10") throw e;
      }
    }
    return [];
  };
  let withEngagement = true;
  let list;
  try {
    list = await fetchPosts(`${base},comments.summary(true).limit(0),shares`);
  } catch (e) {
    if (!(e instanceof GraphError) || e.code !== 10) throw e;
    withEngagement = false;
    list = await fetchPosts(base);
  }
  const posts = [...new Map(list.map((p) => [p.id, p])).values()];
  if (!posts.length) return 0;
  const stats = /* @__PURE__ */ new Map();
  for (let i = 0; i < posts.length; i += 5) {
    await Promise.all(posts.slice(i, i + 5).map(async (p) => {
      const res = await graph(`${p.id}/insights`, {
        metric: Object.keys(POST_COLUMNS).join(","),
        period: "lifetime",
        // không có period, Meta trả thêm bản "day" (=0) cho vài metric
        access_token: ch.access_token
      });
      const s = {};
      for (const m of res.data.filter((x) => !x.period || x.period === "lifetime")) {
        const col = POST_COLUMNS[m.name];
        if (col) s[col] = toNumber(m.values?.[0]?.value ?? m.total_value?.value);
      }
      stats.set(p.id, s);
    }));
  }
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const rows = posts.map((p) => {
    const s = stats.get(p.id);
    return {
      id: p.id,
      channel_id: ch.id,
      platform: ch.platform,
      published_at: p.created_time,
      kind: kindOf(p.status_type, p.permalink_url),
      message: p.message ?? null,
      permalink_url: p.permalink_url ?? null,
      thumbnail_url: p.full_picture ?? null,
      hashtags: extractHashtags(p.message),
      views: Number(s?.views ?? 0),
      viewers: Number(s?.viewers ?? 0),
      reactions: Number(s?.reactions ?? 0),
      clicks: Number(s?.clicks ?? 0),
      video_views: Number(s?.video_views ?? 0),
      ...withEngagement ? { comments: p.comments?.summary?.total_count ?? 0, shares: p.shares?.count ?? 0 } : {},
      stats_at: now4
    };
  });
  const { error } = await sb.social().from("posts").upsert(rows);
  if (error) throw error;
  await snapshotPosts(rows);
  return posts.length;
}
async function refreshCodedPosts(opts) {
  const started = Date.now();
  const olderThan = new Date(Date.now() - opts.olderThanDays * DAY_MS8).toISOString();
  const staleBefore = new Date(Date.now() - opts.staleHours * 36e5).toISOString();
  const { data, error } = await sb.social().from("posts").select("id, channel_id, platform, published_at, views, viewers, reactions, clicks, video_views, thumbnail_url").neq("product_codes", "{}").eq("platform", "facebook").lt("published_at", olderThan).or(`stats_at.is.null,stats_at.lt."${staleBefore}"`).order("stats_at", { ascending: true, nullsFirst: true }).limit(opts.maxPosts);
  if (error) throw error;
  const todo = data ?? [];
  if (!todo.length) return "kh\xF4ng c\xF3 b\xE0i c\u0169 c\u1EA7n l\xE0m m\u1EDBi";
  const tokens = new Map((await activeChannels("facebook")).map((c) => [c.id, c.access_token]));
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const updated = [];
  const touchedIds = [];
  let failed = 0, waiting2 = 0;
  for (let i = 0; i < todo.length; i += 5) {
    if (Date.now() - started > opts.budgetMs) {
      waiting2 = todo.length - i;
      break;
    }
    await Promise.all(todo.slice(i, i + 5).map(async (p) => {
      const base = {
        id: p.id,
        channel_id: p.channel_id,
        platform: p.platform,
        published_at: p.published_at,
        stats_at: now4,
        views: Number(p.views ?? 0),
        viewers: Number(p.viewers ?? 0),
        reactions: Number(p.reactions ?? 0),
        clicks: Number(p.clicks ?? 0),
        video_views: Number(p.video_views ?? 0),
        thumbnail_url: p.thumbnail_url ?? null
      };
      const token = tokens.get(base.channel_id);
      if (!token) {
        failed++;
        touchedIds.push(base.id);
        return;
      }
      try {
        const res = await graph(`${base.id}/insights`, {
          metric: Object.keys(POST_COLUMNS).join(","),
          period: "lifetime",
          access_token: token
        });
        const st = {};
        for (const m of res.data.filter((x) => !x.period || x.period === "lifetime")) {
          const col = POST_COLUMNS[m.name];
          if (col) st[col] = toNumber(m.values?.[0]?.value ?? m.total_value?.value);
        }
        const pic = await graph(`${base.id}`, { fields: "full_picture", access_token: token }).catch(() => null);
        updated.push({ ...base, ...st, ...pic?.full_picture ? { thumbnail_url: pic.full_picture } : {} });
      } catch {
        failed++;
        touchedIds.push(base.id);
      }
    }));
  }
  if (updated.length) {
    for (let i = 0; i < updated.length; i += 500) {
      const { error: uErr } = await sb.social().from("posts").upsert(updated.slice(i, i + 500));
      if (uErr) throw uErr;
    }
  }
  if (touchedIds.length) {
    for (let i = 0; i < touchedIds.length; i += 500) {
      const { error: tErr } = await sb.social().from("posts").update({ stats_at: now4 }).in("id", touchedIds.slice(i, i + 500));
      if (tErr) console.warn("touch stats_at failed:", tErr.message);
    }
  }
  await snapshotPosts(updated.map((u) => ({ id: u.id, published_at: u.published_at, views: u.views, reactions: u.reactions, viewers: u.viewers, clicks: u.clicks })), { includeOld: true });
  return `${updated.length}/${todo.length} b\xE0i c\u0169 g\u1EAFn m\xE3 \u0111\u01B0\u1EE3c l\xE0m m\u1EDBi${failed ? `, ${failed} l\u1ED7i` : ""}${waiting2 ? `, c\xF2n ${waiting2} b\xE0i ch\u1EDD l\u1EA7n sau` : ""}`;
}
async function withRetry2(run, tries = 3) {
  for (let n = 1; ; n++) {
    const res = await run();
    if (!res.error || n >= tries || !/timeout|fetch failed|ECONNRESET|50[234]/i.test(res.error.message ?? "")) return res;
    await new Promise((r) => setTimeout(r, 2e3 * n));
  }
}
async function syncCatalog() {
  const all = salesApiEnabled() ? await fetchApiCatalog() : [];
  for (let from = 0; !salesApiEnabled(); from += 1e3) {
    const { data, error } = await withRetry2(() => supabaseOrders().rpc("fb_product_catalog").order("product_code").range(from, from + 999));
    if (error) throw error;
    all.push(...data);
    if (data.length < 1e3) break;
  }
  const rows = all.map((r) => ({ code: r.product_code, name: r.name, image_url: r.image_url, base_masp: r.base_masp, first_seen_at: r.first_seen_at ?? null }));
  for (let i = 0; i < rows.length; i += 1e3) {
    const { error } = await sb.sales().from("catalog").upsert(rows.slice(i, i + 1e3));
    if (error) throw error;
  }
  return rows.length;
}
async function retagPosts() {
  const [{ data: rulesRow }, { data: rnd }, catalog] = await Promise.all([
    sb.core().from("settings").select("value").eq("key", "hashtag_rules").maybeSingle(),
    fetchAll((a, b) => sb.rnd().from("products").select("code").order("id").range(a, b)).then((data) => ({ data })),
    // phân trang: bảng > 1.000 hồ sơ
    fetchAll((a, b) => sb.sales().from("catalog").select("code").order("code").range(a, b))
  ]);
  const rules = { ...DEFAULT_RULES, ...rulesRow?.value ?? {} };
  const known = new Set(catalog.map((c) => c.code));
  for (const r of rnd ?? []) if (r.code) known.add(r.code);
  for (const l of await loadCodeLinks()) known.add(l.sku_code);
  const POST_COLS = "id, channel_id, platform, published_at, views, viewers, reactions, clicks, video_views, hashtags, product_codes, unknown_codes, content_line, concept, staff_code";
  const posts = await fetchAllByKey(
    (after2, limit) => {
      let q = sb.social().from("posts").select(POST_COLS);
      if (after2) q = q.gt("id", after2);
      return q.order("id").limit(limit);
    },
    (r) => r.id,
    () => fetchAll((a, b) => sb.social().from("posts").select(POST_COLS).order("id").range(a, b))
  );
  const manual = /* @__PURE__ */ new Map();
  const { data: links, error: lErr } = await sb.social().from("post_links").select("post_id, product_id");
  if (!lErr && links?.length) {
    const { data: lp } = await sb.rnd().from("products").select("id, code").in("id", [...new Set(links.map((l) => l.product_id))]);
    const codeOf2 = new Map((lp ?? []).filter((p) => p.code).map((p) => [p.id, String(p.code).toUpperCase()]));
    for (const l of links) {
      const c = codeOf2.get(l.product_id);
      if (c) manual.set(l.post_id, [...manual.get(l.post_id) ?? [], c]);
    }
  }
  const { data: mc, error: mcErr } = await sb.social().from("post_codes").select("post_id, code");
  if (!mcErr) for (const m of mc ?? []) manual.set(m.post_id, [...manual.get(m.post_id) ?? [], String(m.code).toUpperCase()]);
  const changed = [];
  for (const p of posts) {
    const t = parseTags(p.hashtags, known, rules);
    for (const c of manual.get(p.id) ?? []) {
      if (!t.product_codes.includes(c)) t.product_codes.push(c);
      t.unknown_codes = t.unknown_codes.filter((u) => u !== c);
    }
    const same = t.content_line === p.content_line && t.concept === p.concept && t.staff_code === p.staff_code && t.product_codes.join() === p.product_codes.join() && t.unknown_codes.join() === p.unknown_codes.join();
    if (!same) {
      changed.push({
        id: p.id,
        channel_id: p.channel_id,
        platform: p.platform,
        published_at: p.published_at,
        views: Number(p.views ?? 0),
        viewers: Number(p.viewers ?? 0),
        reactions: Number(p.reactions ?? 0),
        clicks: Number(p.clicks ?? 0),
        video_views: Number(p.video_views ?? 0),
        ...t
      });
    }
  }
  for (let i = 0; i < changed.length; i += 200) {
    const part = changed.slice(i, i + 200);
    let { error } = await sb.social().from("posts").upsert(part);
    for (let n = 1; n <= 3 && error && /statement timeout/i.test(error.message); n++) {
      await new Promise((r) => setTimeout(r, 1500 * n));
      ({ error } = await sb.social().from("posts").upsert(part));
    }
    if (error) throw error;
  }
  return changed.length;
}
async function syncAll(opts = {}) {
  const { data: cur } = await sb.core().from("settings").select("value").eq("key", SYNC_LOCK).maybeSingle();
  const at = Number(cur?.value?.at ?? 0);
  if (at && Date.now() - at < SYNC_LOCK_TTL_MS) {
    return [{ account: "\u0110\u1ED3ng b\u1ED9", ok: false, message: `\u0110ang c\xF3 m\u1ED9t l\u1EA7n \u0111\u1ED3ng b\u1ED9 kh\xE1c ch\u1EA1y (b\u1EAFt \u0111\u1EA7u ${Math.round((Date.now() - at) / 1e3)} gi\xE2y tr\u01B0\u1EDBc) \u2014 ch\u1EDD n\xF3 xong r\u1ED3i b\u1EA5m l\u1EA1i` }];
  }
  await sb.core().from("settings").upsert({ key: SYNC_LOCK, value: { at: Date.now() } });
  try {
    const t0 = Date.now(), results = await syncAllRun(opts), bad = results.filter((r) => !r.ok);
    if (results.length) await logSystem({
      kind: "sync_all",
      ok: !bad.length,
      summary: `${results.length} b\u01B0\u1EDBc, ${bad.length} l\u1ED7i${bad[0] ? ` \xB7 ${bad[0].account}: ${bad[0].message}` : ""}`,
      detail: { ms: Date.now() - t0, days: opts.days, errors: bad.slice(0, 5).map((r) => ({ account: r.account, message: r.message })) },
      actor: opts.by ?? null
    });
    return results;
  } finally {
    await sb.core().from("settings").delete().eq("key", SYNC_LOCK);
  }
}
async function syncAllRun({ days = 3, postDays = 30, budgetMs = 19e4, concurrency = 4, minAgeMin = 45, heavy = "auto", heavyEveryMin = 180, onBatch } = {}) {
  const startedMs = Date.now();
  const results = [];
  const step = async (job, label, fn, channelId = null, report = true) => {
    const startedAt = /* @__PURE__ */ new Date();
    try {
      const msg2 = await fn();
      await log(job, channelId, "success", msg2, startedAt);
      if (report) results.push({ account: label, ok: true, message: msg2 });
    } catch (e) {
      await log(job, channelId, "error", errMsg(e), startedAt);
      results.push({ account: label, ok: false, message: errMsg(e) });
    }
  };
  const lastHeavy = await sb.core().from("sync_runs").select("finished_at").eq("job", "retag").eq("status", "success").order("finished_at", { ascending: false }).limit(1).maybeSingle();
  const lastHeavyAt = lastHeavy.data?.finished_at ? Date.parse(lastHeavy.data.finished_at) : 0;
  const runHeavy = heavy === true || heavy === "auto" && Date.now() - lastHeavyAt > heavyEveryMin * 6e4;
  if (runHeavy) {
    for (const t of metaTokens()) {
      await step(
        "setup",
        `Danh s\xE1ch Trang (${TOKEN_LABELS[t.source]})`,
        async () => `${(await setupChannels(t.token, t.source)).length} k\xEAnh`,
        `token:${t.source}`,
        false
      );
    }
  }
  const fbToken = await activeChannels("facebook");
  const fbFromApi = await apiFreshFacebook(fbToken.map((c) => c.id));
  const fbAll = fbToken.filter((c) => !fbFromApi.has(c.id));
  if (fbFromApi.size) {
    const { data: recent } = await sb.core().from("sync_runs").select("channel_id, status, started_at").eq("job", "channel").in("channel_id", [...fbFromApi]).order("started_at", { ascending: false }).limit(400);
    const latest = /* @__PURE__ */ new Map();
    for (const r of recent ?? []) if (!latest.has(r.channel_id)) latest.set(r.channel_id, r.status);
    const stamp = (/* @__PURE__ */ new Date()).toISOString();
    const rows = [...latest].filter(([, st]) => st === "error").map(([channel_id]) => ({ job: "channel", channel_id, status: "success", message: "L\u1EA5y video t\u1EEB API (kh\xF4ng \u0111\u1ED3ng b\u1ED9 tr\u1EF1c ti\u1EBFp qua Meta)", started_at: stamp, finished_at: stamp }));
    if (rows.length) await sb.core().from("sync_runs").insert(rows);
  }
  const ttAll = await activeTikTok();
  const ytAll = await activeYouTube();
  const all = [
    ...fbAll.map((ch) => ({
      id: ch.id,
      name: ch.name,
      platform: "facebook",
      last_synced_at: ch.last_synced_at,
      run: async () => {
        const { count } = await sb.social().from("channel_daily").select("*", { count: "exact", head: true }).eq("channel_id", ch.id);
        const isNew = !count;
        const d = await syncChannelDaily(ch, isNew ? Math.max(days, 365) : days);
        const p = await syncPosts(ch, isNew ? Math.max(postDays, 90) : postDays);
        return `${isNew ? "K\xEAnh m\u1EDBi, " : ""}${d} ng\xE0y s\u1ED1 li\u1EC7u, ${p} b\xE0i \u0111\u0103ng`;
      }
    })),
    ...ttAll.map((ch) => ({
      id: ch.id,
      name: ch.name,
      platform: "tiktok",
      last_synced_at: ch.last_synced_at,
      run: async () => {
        const r = await syncTikTokChannel(ch, Math.max(postDays, 30), extractHashtags);
        return `TikTok: ${r.posts} video, +${r.newViews} l\u01B0\u1EE3t xem m\u1EDBi`;
      }
    })),
    ...ytAll.map((ch) => ({
      id: ch.id,
      name: ch.name,
      platform: "youtube",
      last_synced_at: ch.last_synced_at,
      run: async () => {
        const r = await syncYouTubeChannel(ch, Math.max(postDays, 30), extractHashtags);
        return `YouTube: ${r.posts} video, +${r.newViews} l\u01B0\u1EE3t xem m\u1EDBi`;
      }
    }))
  ];
  const ageOk = (c) => !c.last_synced_at || Date.now() - Date.parse(c.last_synced_at) > minAgeMin * 6e4;
  const queue = all.filter(ageOk).sort((x, y) => (x.last_synced_at ? Date.parse(x.last_synced_at) : 0) - (y.last_synced_at ? Date.parse(y.last_synced_at) : 0));
  const eligible = queue.length;
  let done3 = 0, cut = false;
  const worker = async () => {
    for (; ; ) {
      if (Date.now() - startedMs > budgetMs) {
        cut = true;
        return;
      }
      const ch = queue.shift();
      if (!ch) return;
      await step("channel", ch.name, ch.run, ch.id);
      done3++;
      await sb.social().from("channels").update({ last_synced_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", ch.id);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  const left = queue.length;
  results.push({
    account: "\u0110\u1ED3ng b\u1ED9 theo l\xF4",
    ok: true,
    message: `${done3}/${eligible} k\xEAnh \u0111\u1EBFn l\u01B0\u1EE3t \u0111\xE3 \u0111\u1ED3ng b\u1ED9${fbFromApi.size ? ` \xB7 ${fbFromApi.size} Page l\u1EA5y video t\u1EEB API (kh\xF4ng \u0111\u1ED3ng b\u1ED9 tr\u1EF1c ti\u1EBFp)` : ""}${left ? ` \xB7 c\xF2n ${left} k\xEAnh ch\u1EDD l\u01B0\u1EE3t sau (b\u1EA5m l\u1EA1i ho\u1EB7c ch\u1EDD l\u1EA7n t\u1EF1 \u0111\u1ED9ng)` : ""}${all.length - eligible > 0 ? ` \xB7 ${all.length - eligible} k\xEAnh c\xF2n m\u1EDBi n\xEAn b\u1ECF qua` : ""}${cut ? " \xB7 d\u1EEBng s\u1EDBm v\xEC h\u1EBFt th\u1EDDi gian" : ""}`
  });
  bustSoft(TAG.sync);
  const heavyWillRun = runHeavy && Date.now() - startedMs <= 215e3;
  if (!heavyWillRun) {
    void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then(async (m) => {
      if (done3 > 0 && await m.postsChangedSinceSummary()) {
        bustSoft(TAG.spuData);
        m.scheduleSpuSummaryRefresh();
      }
    }).catch(() => {
    });
  }
  onBatch?.({ left: all.length && "last_synced_at" in all[0] ? left : 0 });
  if (!runHeavy || Date.now() - startedMs > 215e3) {
    pingRnd();
    return results;
  }
  if (process.env.ORDERS_SUPABASE_URL) {
    await step("catalog", "Danh m\u1EE5c s\u1EA3n ph\u1EA9m", async () => `${await syncCatalog()} m\xE3 s\u1EA3n ph\u1EA9m`, null, false);
  }
  await step("retag", "T\xE1ch hashtag", async () => `${await retagPosts()} b\xE0i c\u1EADp nh\u1EADt nh\xE3n`, null, false);
  await step("old_posts", "L\xE0m m\u1EDBi b\xE0i c\u0169 g\u1EAFn m\xE3", async () => {
    const budget = Math.min(7e4, 285e3 - (Date.now() - startedMs) - 2e4);
    if (budget < 8e3) return "b\u1ECF qua (h\u1EBFt th\u1EDDi gian) \u2014 l\xE0m \u1EDF l\u1EA7n sau";
    return refreshCodedPosts({ maxPosts: 600, budgetMs: budget, olderThanDays: postDays, staleHours: 20 });
  }, null, false);
  bustSoft(TAG.spuData);
  void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then((m) => m.scheduleSpuSummaryRefresh()).catch(() => {
  });
  await sb.core().rpc("prune_sync_runs", { keep_days: 30 });
  await pruneSnapshots();
  pingRnd();
  return results;
}
async function syncEvaluate({ minAgeMin = 0, only } = {}) {
  if (minAgeMin > 0 && only !== "metrics") {
    const { data: last } = await sb.core().from("sync_runs").select("finished_at").eq("job", "evaluate").eq("status", "success").order("finished_at", { ascending: false }).limit(1).maybeSingle();
    const at2 = last?.finished_at ? Date.parse(last.finished_at) : 0;
    if (at2 && Date.now() - at2 < minAgeMin * 6e4) return [{ account: "\u0110\xE1nh gi\xE1", ok: true, message: `B\u1ECF qua \u2014 v\u1EEBa ch\u1EA5m c\xE1ch \u0111\xE2y ${Math.round((Date.now() - at2) / 6e4)} ph\xFAt` }];
  }
  const { data: cur } = await sb.core().from("settings").select("value").eq("key", EVAL_LOCK).maybeSingle();
  const at = Number(cur?.value?.at ?? 0);
  if (at && Date.now() - at < EVAL_LOCK_TTL_MS) return [{ account: "\u0110\xE1nh gi\xE1", ok: false, message: "\u0110ang c\xF3 m\u1ED9t l\u1EA7n ch\u1EA5m kh\xE1c ch\u1EA1y" }];
  await sb.core().from("settings").upsert({ key: EVAL_LOCK, value: { at: Date.now(), step: only ?? "all" } });
  const results = [];
  const t0 = Date.now();
  const timeline = [];
  const mark = (step2) => {
    timeline.push(`${((Date.now() - t0) / 1e3).toFixed(1)}s ${step2}`);
    return sb.core().from("settings").upsert({ key: "evaluate_progress", value: { step: step2, at: (/* @__PURE__ */ new Date()).toISOString(), since_ms: Date.now() - t0, timeline } });
  };
  const step = async (job, label, fn) => {
    const startedAt = /* @__PURE__ */ new Date();
    await mark(`${job}:start`);
    try {
      let retried = "";
      const msg2 = await retryOnBusy(fn, {
        waitMs: 3e4,
        canRetry: () => Date.now() - t0 < 15e4,
        onRetry: (e) => {
          retried = ` (ch\u1EA1y l\u1EA1i sau l\u1ED7i: ${errMsg(e)})`;
          return mark(`${job}:retry`);
        }
      });
      await log(job, null, "success", msg2 + retried, startedAt);
      results.push({ account: label, ok: true, message: msg2 + retried });
    } catch (e) {
      await log(job, null, "error", errMsg(e), startedAt);
      results.push({ account: label, ok: false, message: errMsg(e) });
    }
    await mark(`${job}:done`);
  };
  let beat = 0;
  const heartbeat = setInterval(() => {
    const m = process.memoryUsage();
    void Promise.resolve(sb.core().from("settings").upsert({ key: "evaluate_heartbeat", value: { n: ++beat, at: (/* @__PURE__ */ new Date()).toISOString(), elapsed_s: Math.round((Date.now() - t0) / 1e3), rss_mb: Math.round(m.rss / 1048576), heap_mb: Math.round(m.heapUsed / 1048576), step: timeline[timeline.length - 1] ?? null, only: only ?? "all" } })).then(() => void 0, () => void 0);
  }, 5e3);
  try {
    if (only !== "metrics") await step("evaluate", "\u0110\xE1nh gi\xE1 t\u1EF1 \u0111\u1ED9ng", async () => {
      const r = await evaluateAll((st) => mark(`evaluate:${st}`));
      return `${r.evaluated} m\xE3 \u0111\u01B0\u1EE3c \u0111\xE1nh gi\xE1${r.created ? `, t\u1EF1 t\u1EA1o ${r.created} m\u1EABu` : ""}`;
    });
    if (only !== "evaluate") await step("metrics", "K\xE9o s\u1ED1 li\u1EC7u m\u1EABu R&D", refreshProductMetrics);
    if (only !== "evaluate") {
      bustSoft(TAG.spuData);
      void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then((m) => m.scheduleSpuSummaryRefresh()).catch(() => {
      });
      pingRnd();
    }
    return results;
  } finally {
    clearInterval(heartbeat);
    await sb.core().from("settings").delete().eq("key", EVAL_LOCK);
  }
}
var DAY_MS8, MAX_RANGE_DAYS, metricDate, isoDate, SYNC_LOCK, SYNC_LOCK_TTL_MS, EVAL_LOCK, EVAL_LOCK_TTL_MS;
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
    DAY_MS8 = 864e5;
    MAX_RANGE_DAYS = 90;
    metricDate = (endTime) => new Date(new Date(endTime).getTime() - DAY_MS8).toISOString().slice(0, 10);
    isoDate = (d) => d.toISOString().slice(0, 10);
    SYNC_LOCK = "sync_lock";
    SYNC_LOCK_TTL_MS = 6 * 6e4;
    EVAL_LOCK = "evaluate_lock";
    EVAL_LOCK_TTL_MS = 6 * 6e4;
  }
});

// packages/ncptsp-core/entries/mut.handlers.ts
var mut_handlers_exports = {};
__export(mut_handlers_exports, {
  NestRedirect: () => NestRedirect,
  addRow: () => addRow,
  addTeamTags: () => addTeamTags,
  addYouTubeChannels: () => addYouTubeChannels,
  assignHandoff: () => assignHandoff,
  attachGridImage: () => attachGridImage,
  attachImage: () => attachImage,
  attachPostCode: () => attachPostCode,
  buildVideoTable: () => buildVideoTable,
  cancelHandoff: () => cancelHandoff,
  cancelSession: () => cancelSession,
  changeOwnPassword: () => changeOwnPassword,
  claimPage: () => claimPage,
  compareVideoTable: () => compareVideoTable,
  confirmResult: () => confirmResult,
  connectPages: () => connectPages,
  createChatImageUpload: () => createChatImageUpload,
  createCollection: () => createCollection,
  createGridUpload: () => createGridUpload,
  createImageUpload: () => createImageUpload,
  createPushRequest: () => createPushRequest,
  createRndProduct: () => createRndProduct,
  createTestCodeAction: () => createTestCodeAction,
  createUser: () => createUser,
  createVideoRequest: () => createVideoRequest,
  deactivateChannel: () => deactivateChannel,
  decideApproval: () => decideApproval,
  deletePushRequest: () => deletePushRequest,
  deleteRows: () => deleteRows,
  detachPostCode: () => detachPostCode,
  endTest: () => endTest,
  fetchOlderProductMessages: () => fetchOlderProductMessages,
  fetchProductMessages: () => fetchProductMessages,
  getGridPrefs: () => getGridPrefs,
  getScoreView: () => getScoreView,
  importInventory: () => importInventory,
  importInventoryParsed: () => importInventoryParsed,
  importProductImages: () => importProductImages,
  importProductImagesParsed: () => importProductImagesParsed,
  importReceipts: () => importReceipts,
  importSales: () => importSales,
  killItem: () => killItem,
  linkPostProduct: () => linkPostProduct,
  linkSku: () => linkSku,
  linkSpuAction: () => linkSpuAction,
  loadChannelBreakdown: () => loadChannelBreakdown,
  logoutAll: () => logoutAll,
  moveHandoff: () => moveHandoff,
  mutUserAls: () => mutUserAls,
  recallProductMessage: () => recallProductMessage,
  rediscoverChannels: () => rediscoverChannels,
  register: () => register,
  rejectUser: () => rejectUser,
  releasePage: () => releasePage,
  removeGridImage: () => removeGridImage,
  removeImage: () => removeImage,
  removeTeamTag: () => removeTeamTag,
  requestCraft: () => requestCraft,
  resetPassword: () => resetPassword,
  restoreItem: () => restoreItem,
  restoreRows: () => restoreRows,
  reviewMediaWin: () => reviewMediaWin,
  saveCell: () => saveCell,
  saveCommercialInputs: () => saveCommercialInputs,
  saveCommercialRules: () => saveCommercialRules,
  saveDefaultKpi: () => saveDefaultKpi,
  saveGridPrefs: () => saveGridPrefs,
  saveOptionList: () => saveOptionList,
  saveScore: () => saveScore,
  saveStockRules: () => saveStockRules,
  saveTeam: () => saveTeam,
  saveVideoKpi: () => saveVideoKpi,
  saveWinRules: () => saveWinRules,
  saveWindowDays: () => saveWindowDays,
  searchProducts: () => searchProducts,
  searchSpus: () => searchSpus,
  sendProductMessage: () => sendProductMessage,
  setAgeOverride: () => setAgeOverride,
  setChannelTeam: () => setChannelTeam,
  setGridImages: () => setGridImages,
  setPushStatus: () => setPushStatus,
  setRndPage: () => setRndPage,
  skipTo: () => skipTo,
  startProduction: () => startProduction,
  startTest: () => startTest,
  submitForApproval: () => submitForApproval,
  syncNow: () => syncNow,
  syncVideosNow: () => syncVideosNow,
  syncYouTubeNow: () => syncYouTubeNow,
  unlinkPostProduct: () => unlinkPostProduct,
  unlinkSpuAction: () => unlinkSpuAction,
  updateCollection: () => updateCollection,
  updateOwnProfile: () => updateOwnProfile,
  updateRndProduct: () => updateRndProduct,
  updateSession: () => updateSession,
  updateUser: () => updateUser
});
module.exports = __toCommonJS(mut_handlers_exports);
init_session_worker();
init_next_navigation();

// src/lib/action-result.ts
function isNextNavigationError(e) {
  const msg2 = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : String(e);
  return msg2 === "NEXT_REDIRECT" || msg2 === "NEST_REDIRECT" || msg2 === "NEXT_NOT_FOUND" || e?.digest?.startsWith?.("NEXT_") === true || e?.name === "NestRedirect";
}
async function attempt(fn) {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const msg2 = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : String(e);
    if (isNextNavigationError(e)) throw e;
    console.error("[action]", e);
    return { error: msg2 || "L\u1ED7i kh\xF4ng x\xE1c \u0111\u1ECBnh" };
  }
}
function unwrap(r) {
  if (r && typeof r === "object" && "error" in r && typeof r.error === "string") throw new Error(r.error);
  return r && typeof r === "object" && "data" in r ? r.data : r;
}

// src/app/(dash)/grid-prefs-actions.ts
init_nest();
init_session_worker();
init_admin();
var MAX_BYTES = 2e4;
var keyOf = (userId, table) => `grid:${userId}:${table.slice(0, 40).replace(/[^\w-]/g, "_")}`;
async function getGridPrefs(table) {
  return viaNest("GRID_PREFS", "getGridPrefs", [table], () => attempt(async () => {
    const user = await requireActionUser();
    const { data } = await sb.core().from("settings").select("value").eq("key", keyOf(user.id, table)).maybeSingle();
    return data?.value ?? null;
  }));
}
async function saveGridPrefs(table, prefs) {
  return viaNest("GRID_PREFS", "saveGridPrefs", [table, prefs], () => attempt(async () => {
    const user = await requireActionUser();
    if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) throw new Error("Tu\u1EF3 ch\u1ECDn kh\xF4ng h\u1EE3p l\u1EC7");
    if (JSON.stringify(prefs).length > MAX_BYTES) throw new Error("Tu\u1EF3 ch\u1ECDn qu\xE1 l\u1EDBn");
    const { error } = await sb.core().from("settings").upsert({ key: keyOf(user.id, table), value: prefs, updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() });
    if (error) throw new Error(error.message);
  }));
}

// src/app/(dash)/account/actions.ts
init_next_headers();
init_next_cache();
init_next_navigation();
init_cache_tags();
init_session_worker();
init_admin();

// src/lib/auth-store.ts
init_server_only();
var import_bcryptjs = __toESM(require("bcryptjs"));
init_admin();
var COST = 12;
async function createCredential(userId, password) {
  const password_hash = await import_bcryptjs.default.hash(password, COST);
  const { error } = await sb.core().from("auth_credentials").insert({ user_id: userId, password_hash });
  if (error) throw new Error(error.message);
}
async function setPassword(userId, password) {
  const password_hash = await import_bcryptjs.default.hash(password, COST);
  const { error } = await sb.core().from("auth_credentials").upsert(
    { user_id: userId, password_hash, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
    { onConflict: "user_id" }
  );
  if (error) throw new Error(error.message);
}
async function deleteCredential(userId) {
  await sb.core().from("auth_credentials").delete().eq("user_id", userId);
}
async function revokeAllSessionsFor(userId) {
  await sb.core().from("auth_refresh_tokens").update({ revoked_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("user_id", userId);
}

// src/app/(dash)/account/actions.ts
init_nest();
async function updateOwnProfile(fullName) {
  return viaNest("ACCOUNT", "updateOwnProfile", [fullName], () => attempt(async () => {
    const user = await requireActionUser();
    const name = fullName.trim().replace(/\s+/g, " ").slice(0, 80);
    if (name.length < 2) throw new Error("H\u1ECD t\xEAn t\u1ED1i thi\u1EC3u 2 k\xFD t\u1EF1");
    const { error } = await sb.core().from("profiles").update({ full_name: name }).eq("id", user.id);
    if (error) throw new Error(error.message);
    bust(TAG.profiles);
    revalidatePath("/", "layout");
    return name;
  }));
}
async function logoutAll() {
  return viaNest("ACCOUNT", "logoutAll", [], logoutAllLocal);
}
async function logoutAllLocal() {
  const user = await requireActionUser();
  await revokeAllSessionsFor(user.id);
}

// src/app/(dash)/users/actions.ts
var import_node_crypto = require("node:crypto");
init_next_cache();
init_session_worker();
init_cache_tags();
init_roles();
init_admin();
init_nest();
var tempPassword = () => (0, import_node_crypto.randomBytes)(9).toString("base64url");
async function createUser(_, form) {
  return viaNest("USERS", "createUser", [_, form], () => createUserLocal(_, form));
}
async function createUserLocal(_, form) {
  await requireActionUser(["admin"]);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const fullName = String(form.get("full_name") ?? "").trim();
  const role = String(form.get("role") ?? "");
  const teamId = String(form.get("team_id") ?? "") || null;
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Email kh\xF4ng h\u1EE3p l\u1EC7" };
  if (!fullName) return { error: "Thi\u1EBFu h\u1ECD t\xEAn" };
  if (!ROLES.includes(role)) return { error: "Vai tr\xF2 kh\xF4ng h\u1EE3p l\u1EC7" };
  const password = tempPassword();
  const id = (0, import_node_crypto.randomUUID)();
  const row = { id, email, full_name: fullName, role, ...teamId ? { team_id: teamId } : {} };
  let { error: e2 } = await sb.core().from("profiles").insert({ ...row, approved_at: (/* @__PURE__ */ new Date()).toISOString() });
  if (e2?.code === "PGRST204" || e2?.code === "42703") ({ error: e2 } = await sb.core().from("profiles").insert(row));
  if (e2) return { error: e2.code === "23505" ? "Email n\xE0y \u0111\xE3 c\xF3 t\xE0i kho\u1EA3n" : e2.message };
  try {
    await createCredential(id, password);
  } catch (e) {
    await sb.core().from("profiles").delete().eq("id", id);
    return { error: e instanceof Error ? e.message : "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c m\u1EADt kh\u1EA9u" };
  }
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
  return { created: { email, password } };
}
async function updateUser(id, patch) {
  return viaNest("USERS", "updateUser", [id, patch], () => updateUserLocal(id, patch));
}
async function updateUserLocal(id, patch) {
  const me = await requireActionUser(["admin"]);
  if (id === me.id && (patch.is_active === false || patch.role && patch.role !== "admin")) {
    throw new Error("Kh\xF4ng th\u1EC3 t\u1EF1 kho\xE1 ho\u1EB7c t\u1EF1 b\u1ECF quy\u1EC1n Qu\u1EA3n l\xFD c\u1EE7a ch\xEDnh m\xECnh");
  }
  if (patch.full_name !== void 0) {
    const fn = patch.full_name.trim();
    if (!fn) throw new Error("H\u1ECD t\xEAn kh\xF4ng \u0111\u01B0\u1EE3c \u0111\u1EC3 tr\u1ED1ng");
    patch.full_name = fn;
  }
  if (patch.role && !ROLES.includes(patch.role)) throw new Error("Vai tr\xF2 kh\xF4ng h\u1EE3p l\u1EC7");
  if (patch.team2_id !== void 0 && patch.team2_id && patch.team2_id === patch.team_id) patch.team2_id = null;
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  let { error } = await sb.core().from("profiles").update({ ...patch, ...patch.is_active === true ? { approved_at: now4 } : {}, updated_at: now4 }).eq("id", id);
  if (error && patch.is_active === true && (error.code === "PGRST204" || error.code === "42703")) ({ error } = await sb.core().from("profiles").update({ ...patch, updated_at: now4 }).eq("id", id));
  if (error && "team2_id" in patch && /team2_id/.test(error.message)) throw new Error("Ch\u01B0a ch\u1EA1y migration 100 (Team 2) trong Supabase");
  if (error) throw new Error(error.message);
  if (patch.is_active === false) await revokeAllSessionsFor(id).catch(() => {
  });
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}
async function rejectUser(id) {
  return viaNest("USERS", "rejectUser", [id], () => rejectUserLocal(id));
}
async function rejectUserLocal(id) {
  await requireActionUser(["admin"]);
  let { data: p } = await sb.core().from("profiles").select("is_active, approved_at").eq("id", id).maybeSingle();
  if (!p) ({ data: p } = await sb.core().from("profiles").select("is_active").eq("id", id).maybeSingle());
  const approvedBefore = p && "approved_at" in p ? !!p.approved_at : false;
  if (!p || p.is_active || approvedBefore) throw new Error("Ch\u1EC9 t\u1EEB ch\u1ED1i \u0111\u01B0\u1EE3c t\xE0i kho\u1EA3n \u0111ang ch\u1EDD duy\u1EC7t");
  await deleteCredential(id);
  const { error } = await sb.core().from("profiles").delete().eq("id", id);
  if (error) throw new Error(error.message);
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}
async function resetPassword(id) {
  return viaNest("USERS", "resetPassword", [id], () => attempt(async () => {
    await requireActionUser(["admin"]);
    const password = tempPassword();
    await setPassword(id, password);
    return password;
  }));
}
async function changeOwnPassword(_, form) {
  return viaNest("USERS", "changeOwnPassword", [_, form], () => changeOwnPasswordLocal(_, form));
}
async function changeOwnPasswordLocal(_, form) {
  const user = await requireActionUser();
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) return { error: "M\u1EADt kh\u1EA9u t\u1ED1i thi\u1EC3u 8 k\xFD t\u1EF1" };
  if (pw !== String(form.get("confirm") ?? "")) return { error: "Hai m\u1EADt kh\u1EA9u kh\xF4ng kh\u1EDBp" };
  try {
    await setPassword(user.id, pw);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Kh\xF4ng \u0111\u1ED5i \u0111\u01B0\u1EE3c m\u1EADt kh\u1EA9u" };
  }
  return { ok: true };
}
async function saveTeam(id, name, isActive = true) {
  return viaNest("USERS", "saveTeam", [id, name, isActive], () => saveTeamLocal(id, name, isActive));
}
async function saveTeamLocal(id, name, isActive = true) {
  await requireActionUser(["admin"]);
  const n = name.trim();
  if (!n) throw new Error("Thi\u1EBFu t\xEAn team");
  const { error } = id ? await sb.core().from("teams").update({ name: n, is_active: isActive }).eq("id", id) : await sb.core().from("teams").insert({ name: n });
  if (error) throw new Error(error.code === "23505" ? `Team "${n}" \u0111\xE3 c\xF3` : error.message);
  bust(TAG.profiles, TAG.teams);
  revalidatePath("/users");
  revalidatePath("/team");
}

// src/app/(dash)/team/actions.ts
init_next_cache();
init_session_worker();
init_cache_tags();
init_admin();
init_sync();
init_token();
init_name();

// src/lib/team-tags.ts
init_server_only();
init_admin();
init_name();
init_spu_data();
function parseTags2(input) {
  const tags = [], bad = [];
  for (const raw of input.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)) {
    let m;
    if (m = raw.match(/^tiktok_business_id_(.+)$/i)) tags.push({ raw, kind: "ttid", value: m[1].trim() });
    else if (m = raw.match(/^tiktok_business_(.+)$/i)) tags.push({ raw, kind: "ttn", name: m[1].trim() });
    else if (m = raw.match(/^(?:page_id_)?(\d{6,})$/i)) tags.push({ raw, kind: "page", value: m[1] });
    else bad.push(raw);
  }
  return { tags, bad };
}
async function resolveTags(parsed) {
  const out = /* @__PURE__ */ new Map(), errors = [];
  for (const t of parsed) {
    if (t.kind === "ttn") {
      const id = TT_NAME_PREFIX + normTikTokName(t.name);
      out.set(id, { id, name: t.name, platform: "tiktok", username: t.raw });
    } else if (t.kind === "page") {
      out.set(t.value, { id: t.value, name: `Trang ${t.value}`, platform: "facebook", username: t.raw });
    } else {
      const tag = `tiktok_business_id_${t.value}`;
      let name = (await sb.sales().from("tag_aliases").select("alias_name").eq("tag", tag).maybeSingle()).data?.alias_name;
      if (!name) {
        let data = null;
        const ours = await sb.sales().from("imported_order_lines").select("tags").like("tags", `%${tag}%`).limit(300);
        if (!ours.error && ours.data?.length) data = ours.data.map((r) => ({ sapo_tags: r.tags }));
        else {
          const r = await supabaseOrders().from("orders").select("sapo_tags").like("sapo_tags", `%${tag}%`).limit(300);
          if (r.error) {
            errors.push(`${t.raw}: ${r.error.message}`);
            continue;
          }
          data = r.data;
        }
        const count = /* @__PURE__ */ new Map();
        for (const r of data ?? []) {
          for (const tg of String(r.sapo_tags ?? "").split(",").map((x) => x.trim())) {
            const m = tg.match(/^tiktok_business_(?!id_)(.+)$/i);
            if (m) count.set(m[1].trim(), (count.get(m[1].trim()) ?? 0) + 1);
          }
        }
        const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
        if (!top) {
          errors.push(`${t.raw}: kh\xF4ng c\xF3 \u0111\u01A1n n\xE0o mang tag n\xE0y k\xE8m tag t\xEAn t\xE0i kho\u1EA3n (tiktok_business_<t\xEAn>) \u0111\u1EC3 bi\u1EBFt t\xEAn \u2014 d\xE1n th\xEAm tag t\xEAn`);
          continue;
        }
        name = top[0];
        await sb.sales().from("tag_aliases").upsert({ tag, alias_name: name, hits: top[1], source: "orders", updated_at: (/* @__PURE__ */ new Date()).toISOString() });
      }
      const id = TT_NAME_PREFIX + normTikTokName(name);
      out.set(id, { id, name, platform: "tiktok", username: t.raw });
    }
  }
  return { channels: [...out.values()], errors };
}
async function saveTagChannels(channels, teamId) {
  const added = [], errors = [];
  for (const c of channels) {
    const { data: ex } = await sb.social().from("channels").select("id, team_id, name").eq("id", c.id).maybeSingle();
    if (ex && ex.team_id && ex.team_id !== teamId) {
      const { data: t } = await sb.core().from("teams").select("name").eq("id", ex.team_id).maybeSingle();
      errors.push(`${ex.name}: \u0111ang thu\u1ED9c team ${t?.name ?? "kh\xE1c"} \u2014 g\u1EE1 kh\u1ECFi team \u0111\xF3 tr\u01B0\u1EDBc`);
      continue;
    }
    const { error } = ex ? await sb.social().from("channels").update({ team_id: teamId, is_active: true }).eq("id", c.id) : await sb.social().from("channels").insert({ id: c.id, platform: c.platform, name: c.name, username: c.username, team_id: teamId, is_active: true });
    if (error) errors.push(`${c.name}: ${error.message}`);
    else added.push(c.name);
  }
  if (added.length) invalidateSpuRows();
  return { added, errors };
}

// src/app/(dash)/team/actions.ts
init_nest();
function leadTeam(u, teamIdFromForm) {
  if (u.role === "admin") return teamIdFromForm || null;
  if (u.role === "rnd" && u.is_team_lead && u.team_id) return u.team_id;
  throw new Error("Ch\u1EC9 tr\u01B0\u1EDFng team ho\u1EB7c Qu\u1EA3n l\xFD \u0111\u01B0\u1EE3c ch\u1ECDn Page");
}
async function claimPage(formData) {
  return viaNest("TEAM", "claimPage", [formData], () => claimPageLocal(formData));
}
async function claimPageLocal(formData) {
  const user = await requireActionUser(["admin", "rnd"]);
  const channelId = String(formData.get("channel_id") ?? "");
  const teamId = leadTeam(user, String(formData.get("team_id") ?? ""));
  if (!channelId || !teamId) throw new Error("Thi\u1EBFu Page ho\u1EB7c team");
  const { data, error } = await sb.social().from("channels").update({ team_id: teamId }).eq("id", channelId).is("team_id", null).eq("is_active", true).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Page n\xE0y \u0111\xE3 thu\u1ED9c team kh\xE1c");
  done();
}
async function releasePage(formData) {
  return viaNest("TEAM", "releasePage", [formData], () => releasePageLocal(formData));
}
async function releasePageLocal(formData) {
  const user = await requireActionUser(["admin", "rnd"]);
  const channelId = String(formData.get("channel_id") ?? "");
  let q = sb.social().from("channels").update({ team_id: null }).eq("id", channelId);
  if (user.role !== "admin") {
    const teamId = leadTeam(user, "");
    q = q.eq("team_id", teamId);
  }
  const { error } = await q;
  if (error) throw new Error(error.message);
  done();
}
async function addTeamTags(_, formData) {
  return viaNest("TEAM", "addTeamTags", [_, formData], () => addTeamTagsLocal(_, formData));
}
async function addTeamTagsLocal(_, formData) {
  const user = await requireActionUser(["admin", "rnd"]);
  let teamId;
  try {
    teamId = leadTeam(user, String(formData.get("team_id") ?? ""));
  } catch (e) {
    return { errors: [e.message] };
  }
  if (!teamId) return { errors: ["Ch\u1ECDn team \u0111\u1EC3 th\xEAm tag"] };
  const { tags, bad } = parseTags2(String(formData.get("tags") ?? ""));
  if (!tags.length) return { errors: bad.length ? [`Ch\u01B0a h\u1ED7 tr\u1EE3 d\u1EA1ng tag: ${bad.join(", ")}. D\xF9ng tiktok_business_<t\xEAn>, tiktok_business_id_<m\xE3> ho\u1EB7c page_id_<s\u1ED1>.`] : ["D\xE1n \xEDt nh\u1EA5t 1 tag"] };
  const { channels, errors } = await resolveTags(tags);
  const saved = await saveTagChannels(channels, teamId);
  done();
  return { ok: saved.added.length > 0, added: saved.added, errors: [...errors, ...saved.errors, ...bad.map((b) => `B\u1ECF qua (ch\u01B0a h\u1ED7 tr\u1EE3): ${b}`)] };
}
async function removeTeamTag(formData) {
  return viaNest("TEAM", "removeTeamTag", [formData], () => removeTeamTagLocal(formData));
}
async function removeTeamTagLocal(formData) {
  const user = await requireActionUser(["admin", "rnd"]);
  const id = String(formData.get("channel_id") ?? "");
  if (!id.startsWith(TT_NAME_PREFIX)) throw new Error("Kh\xF4ng ph\u1EA3i tag th\u1EE7 c\xF4ng");
  let q = sb.social().from("channels").delete().eq("id", id);
  if (user.role !== "admin") q = q.eq("team_id", leadTeam(user, ""));
  const { error } = await q;
  if (error) throw new Error(error.message);
  done();
}
function done() {
  bust(TAG.channels);
  revalidatePath("/team");
  revalidatePath("/", "layout");
}
async function connectPages(_, formData) {
  return viaNest("TEAM", "connectPages", [_, formData], () => connectPagesLocal(_, formData));
}
async function connectPagesLocal(_, formData) {
  const user = await requireActionUser(["admin", "rnd"]);
  let teamId;
  try {
    teamId = leadTeam(user, String(formData.get("team_id") ?? ""));
  } catch (e) {
    return { error: e.message };
  }
  if (!teamId) return { error: "Ch\u1ECDn team \u0111\u1EC3 g\xE1n Page" };
  const token = String(formData.get("token") ?? "").trim();
  if (token.length < 60 || /\s/.test(token)) return { error: "Token kh\xF4ng h\u1EE3p l\u1EC7 \u2014 copy nguy\xEAn chu\u1ED7i d\xE0i b\u1EAFt \u0111\u1EA7u b\u1EB1ng EA\u2026 (kh\xF4ng c\xF3 kho\u1EA3ng tr\u1EAFng)" };
  const st = await inspectToken("user", token);
  if (!st.valid) return { error: `Token kh\xF4ng d\xF9ng \u0111\u01B0\u1EE3c: ${st.error ?? "\u0111\xE3 h\u1EBFt h\u1EA1n ho\u1EB7c b\u1ECB thu h\u1ED3i"}. T\u1EA1o token m\u1EDBi theo h\u01B0\u1EDBng d\u1EABn.` };
  if (!st.scopes.includes("pages_show_list")) return { error: "Token thi\u1EBFu quy\u1EC1n pages_show_list \u2014 khi t\u1EA1o token ph\u1EA3i tick quy\u1EC1n n\xE0y (xem h\u01B0\u1EDBng d\u1EABn)." };
  try {
    const r = await connectTeamPages(token, teamId);
    if (!r.connected.length && !r.skipped.length) return { error: `T\xE0i kho\u1EA3n ${st.owner ?? ""} kh\xF4ng qu\u1EA3n tr\u1ECB Trang n\xE0o (ho\u1EB7c ch\u01B0a tick ch\u1ECDn Trang \u1EDF b\u01B0\u1EDBc c\u1EA5p quy\u1EC1n).`.trim() };
    const { data: teams } = await sb.core().from("teams").select("id, name");
    const tName = new Map((teams ?? []).map((t) => [t.id, t.name]));
    revalidatePath("/team");
    revalidatePath("/", "layout");
    return {
      ok: true,
      connected: r.connected,
      skipped: r.skipped.map((s) => `${s.name} (\u0111ang thu\u1ED9c team ${tName.get(s.teamId) ?? "kh\xE1c"})`),
      warning: st.missing.length ? `Token thi\u1EBFu quy\u1EC1n: ${st.missing.join(", ")} \u2014 s\u1ED1 li\u1EC7u c\xF3 th\u1EC3 kh\xF4ng \u0111\u1EA7y \u0111\u1EE7 (vd read_insights \u0111\u1EC3 l\u1EA5y traffic).` : void 0
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c \u2014 th\u1EED l\u1EA1i ho\u1EB7c t\u1EA1o token m\u1EDBi" };
  }
}
async function deactivateChannel(formData) {
  return viaNest("TEAM", "deactivateChannel", [formData], () => deactivateChannelLocal(formData));
}
async function deactivateChannelLocal(formData) {
  await requireActionUser(["admin"]);
  const channelId = String(formData.get("channel_id") ?? "");
  if (!channelId) throw new Error("Thi\u1EBFu k\xEAnh");
  const { error } = await sb.social().from("channels").update({ is_active: false, is_rnd: false, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", channelId);
  if (error) throw new Error(error.message);
  bust(TAG.channels, TAG.sync, TAG.spuData);
  for (const p of ["/team", "/rnd-library", "/posts", "/spu", "/kpi"]) revalidatePath(p);
}
async function setRndPage(formData) {
  return viaNest("TEAM", "setRndPage", [formData], () => setRndPageLocal(formData));
}
async function setRndPageLocal(formData) {
  await requireActionUser(["admin"]);
  const channelId = String(formData.get("channel_id") ?? "");
  const on = String(formData.get("on") ?? "") === "1";
  const { error } = await sb.social().from("channels").update({ is_rnd: on }).eq("id", channelId);
  if (error) throw new Error(error.code === "42703" || error.code === "PGRST204" ? "Ch\u01B0a ch\u1EA1y migration 022 trong Supabase" : error.message);
  bust(TAG.channels);
  revalidatePath("/team");
  revalidatePath("/rnd-library");
}

// src/app/(dash)/team/meta-actions.ts
init_next_cache();
init_session_worker();
init_cache_tags();
init_admin();
init_sync();
init_token();
init_nest();
async function rediscoverChannels() {
  return viaNest("TEAM", "rediscoverChannels", [], () => rediscoverChannelsLocal());
}
async function rediscoverChannelsLocal() {
  await requireActionUser(["admin"]);
  const out = [];
  for (const t of metaTokens()) {
    try {
      const ch = await setupChannels(t.token, t.source);
      out.push({ label: TOKEN_LABELS[t.source], ok: true, message: `${ch.length} k\xEAnh` });
    } catch (e) {
      out.push({ label: TOKEN_LABELS[t.source], ok: false, message: e instanceof Error ? e.message : String(e) });
    }
  }
  revalidatePath("/", "layout");
  return out;
}
async function setChannelTeam(channelId, teamId) {
  return viaNest("TEAM", "setChannelTeam", [channelId, teamId], () => setChannelTeamLocal(channelId, teamId));
}
async function setChannelTeamLocal(channelId, teamId) {
  await requireActionUser(["admin"]);
  const { error } = await sb.social().from("channels").update({ team_id: teamId || null }).eq("id", channelId);
  if (error) throw new Error(error.message);
  bust(TAG.channels);
  revalidatePath("/team");
  revalidatePath("/rnd/traffic");
  revalidatePath("/rnd/win");
}

// src/app/(dash)/kpi/actions.ts
init_next_cache();
init_session_worker();
init_admin();
init_cache_tags();
init_kpi_constants();
init_engine();
init_spu_rules();

// src/lib/order-cost.ts
var orderMakeCost = (o2) => Number(o2.cost ?? 0) * (o2.qty && o2.qty > 0 ? Number(o2.qty) : 1);
var orderOtherCost = (o2) => Number(o2.cost_other ?? 0);
var orderCost = (o2) => orderMakeCost(o2) + orderOtherCost(o2);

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
  const missing3 = [];
  if (i.price === null) missing3.push("ch\u01B0a c\xF3 gi\xE1 b\xE1n");
  if (i.unitCost === null) missing3.push("ch\u01B0a c\xF3 gi\xE1 v\u1ED1n");
  if (!i.launchDate) missing3.push("ch\u01B0a c\xF3 ng\xE0y m\u1EDF b\xE1n");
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
  const get2 = (k) => checks.find((c) => c.key === k)?.ok;
  const hardFail = unitMargin !== null && unitMargin <= 0 || !i.winMet || get2("breakeven") === false && get2("margin") === false;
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
    missing: missing3
  };
}

// src/lib/commercial-eval.ts
init_vn_date();
var COMMERCIAL_RULES_KEY = "commercial_rules";
var DAY9 = 864e5;
var vnDay8 = (d) => VN_DAY_FMT.format(d);
var dayDiff2 = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY9);
var addDays6 = (d, n) => new Date(Date.parse(d) + n * DAY9).toISOString().slice(0, 10);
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
  const today2 = vnDay8(/* @__PURE__ */ new Date());
  let sales = [];
  let onHand = null;
  if (launchDate && salesCodes.length) {
    sales = await loadDailySales({ codes: salesCodes, from: launchDate, to: today2 });
  }
  if (salesCodes.length) {
    const { data: st, error } = await sb.sales().from("inventory_stock").select("stock").in("code", salesCodes);
    if (!error && st?.length) onHand = st.reduce((t, r) => t + Number(r.stock ?? 0), 0);
  }
  const sum = (rows, k) => rows.reduce((t, r) => t + Number(r[k] ?? 0), 0);
  const soldGross = sum(sales, "qty_sold"), returned = sum(sales, "qty_returned"), sold = soldGross - returned;
  const daysSinceLaunch = launchDate ? Math.max(0, dayDiff2(launchDate, today2) + 1) : null;
  const perDay = (n) => {
    if (!daysSinceLaunch) return null;
    const eff = Math.min(n, daysSinceLaunch), from = addDays6(today2, -(eff - 1));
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

// src/app/(dash)/kpi/actions.ts
init_system_log();
init_nest();
var str = (f, k) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
var int = (f, k, min = 0) => {
  const n = Math.round(Number(f.get(k)));
  return Number.isFinite(n) && n >= min ? n : null;
};
async function reevaluate() {
  try {
    const r = await evaluateAll();
    return `\u0110\xE3 ch\u1EA5m l\u1EA1i ${r.evaluated} m\xE3 theo KPI m\u1EDBi.`;
  } catch (e) {
    console.error("reevaluate:", e);
    return "\u0110\xE3 l\u01B0u; k\u1EBFt qu\u1EA3 s\u1EBD c\u1EADp nh\u1EADt \u1EDF l\u1EA7n \u0111\u1ED3ng b\u1ED9 k\u1EBF ti\u1EBFp.";
  }
}
function refreshPages() {
  for (const p of ["/kpi", "/rnd/dashboard", "/spu"]) revalidatePath(p);
  void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then((m) => m.scheduleSpuSummaryRefresh()).catch(() => {
  });
}
async function saveDefaultKpiRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  const goal = str(form, "goal_code");
  if (goal !== "traffic" && goal !== "sales") return { error: "Ch\u1EC9 s\u1EEDa \u0111\u01B0\u1EE3c KPI Traffic ho\u1EB7c KPI B\xE1n h\xE0ng" };
  let raw;
  try {
    raw = JSON.parse(String(form.get("rules") ?? "[]"));
  } catch {
    return { error: "\u0110i\u1EC1u ki\u1EC7n KPI kh\xF4ng h\u1EE3p l\u1EC7" };
  }
  const rules = parseRules(raw);
  if (typeof rules === "string") return { error: rules };
  const minDays = int(form, "min_days"), minViews = int(form, "min_views");
  if (minDays === null || minViews === null) return { error: "S\u1ED1 ng\xE0y / l\u01B0\u1EE3t xem t\u1ED1i thi\u1EC3u ph\u1EA3i l\xE0 s\u1ED1 h\u1EE3p l\u1EC7" };
  const { data, error } = await sb.rnd().from("kpi_templates").update({
    rules,
    match: form.get("match") === "any" ? "any" : "all",
    min_days: minDays,
    min_views: minViews,
    updated_by: user.id,
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  }).eq("goal_code", goal).eq("is_default", true).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Ch\u01B0a c\xF3 b\u1ED9 KPI m\u1EB7c \u0111\u1ECBnh cho m\u1EE5c ti\xEAu n\xE0y" };
  const message = await reevaluate();
  refreshPages();
  return { ok: true, message };
}
async function saveWindowDaysRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  const days = int(form, "window_days", 3);
  if (days === null || days > 90) return { error: "C\u1EEDa s\u1ED5 test ph\u1EA3i t\u1EEB 3 \u0111\u1EBFn 90 ng\xE0y" };
  const db = sb.core();
  const { data: cur } = await db.from("settings").select("value").eq("key", "evaluation").maybeSingle();
  if (!cur) return { error: "Ch\u01B0a c\xF3 c\xE0i \u0111\u1EB7t \u0111\xE1nh gi\xE1 (core.settings.evaluation)" };
  const { error } = await db.from("settings").update({ value: { ...cur.value, window_days: days }, updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("key", "evaluation");
  if (error) return { error: error.message };
  const message = await reevaluate();
  refreshPages();
  return { ok: true, message };
}
async function patchSpuRules(userId, patch) {
  const db = sb.core();
  if (patch === null) {
    const { error: error2 } = await db.from("settings").delete().eq("key", SPU_RULES_KEY);
    return error2?.message ?? null;
  }
  const { data: cur } = await db.from("settings").select("value").eq("key", SPU_RULES_KEY).maybeSingle();
  const { error } = await db.from("settings").upsert({ key: SPU_RULES_KEY, value: { ...cur?.value ?? {}, ...patch }, updated_by: userId, updated_at: (/* @__PURE__ */ new Date()).toISOString() });
  return error?.message ?? null;
}
var refreshSpu = () => {
  for (const p of ["/kpi", "/spu", "/rnd/dashboard"]) revalidatePath(p);
  void Promise.resolve().then(() => (init_spu_summary(), spu_summary_exports)).then((m) => m.scheduleSpuSummaryRefresh()).catch(() => {
  });
};
async function saveWinRulesRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  if (form.get("intent") === "reset") {
    const err2 = await patchSpuRules(user.id, { win: null });
    if (err2) return { error: err2 };
    const message2 = await reevaluate();
    refreshSpu();
    refreshPages();
    return { ok: true, message: "\u0110\xE3 kh\xF4i ph\u1EE5c quy t\u1EAFc Win theo bi\xEAn b\u1EA3n h\u1ECDp \xB7 " + message2 };
  }
  const views = int(form, "traffic_views", 1), comments = int(form, "traffic_comments"), tDays = int(form, "traffic_days", 1);
  const qty = int(form, "order_qty", 1), oDays = int(form, "order_days", 1);
  if (views === null || comments === null || tDays === null || qty === null || oDays === null) return { error: "M\u1ECDi \xF4 ph\u1EA3i l\xE0 s\u1ED1 nguy\xEAn (l\u01B0\u1EE3t xem, s\u1ED1 s\u1EA3n ph\u1EA9m v\xE0 s\u1ED1 ng\xE0y t\u1EEB 1 tr\u1EDF l\xEAn)" };
  if (tDays > 30 || oDays > 30) return { error: "S\u1ED1 ng\xE0y t\u1ED1i \u0111a l\xE0 30 (d\u1EEF li\u1EC7u b\xE1n ch\u1EC9 c\xF3 30 ng\xE0y g\u1EA7n nh\u1EA5t \u1EDF b\u1EA3ng t\u1ED5ng h\u1EE3p)" };
  const err = await patchSpuRules(user.id, { win: { traffic: { days: tDays, views, comments }, order: { days: oDays, qty } } });
  if (err) return { error: err };
  const message = await reevaluate();
  refreshSpu();
  refreshPages();
  return { ok: true, message: "\u0110\xE3 l\u01B0u quy t\u1EAFc Win \xB7 " + message };
}
async function saveStockRulesRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  if (form.get("intent") === "reset") {
    const err2 = await patchSpuRules(user.id, null);
    if (err2) return { error: err2 };
    refreshSpu();
    return { ok: true, message: "\u0110\xE3 kh\xF4i ph\u1EE5c ng\u01B0\u1EE1ng m\u1EB7c \u0111\u1ECBnh" };
  }
  const slowBelow = int(form, "slow_below"), normalBelow = int(form, "normal_below");
  if (slowBelow === null || normalBelow === null) return { error: "Hai \xF4 ph\u1EA3i l\xE0 s\u1ED1 nguy\xEAn t\u1EEB 0 tr\u1EDF l\xEAn" };
  if (slowBelow < 1) return { error: "Ng\u01B0\u1EE1ng b\xE1n ch\u1EADm ph\u1EA3i t\u1EEB 1 s\u1EA3n ph\u1EA9m (SL = 0 lu\xF4n l\xE0 t\u1ED3n x\u1EA5u)" };
  if (normalBelow <= slowBelow) return { error: "Ng\u01B0\u1EE1ng b\xE1n th\u01B0\u1EDDng ph\u1EA3i l\u1EDBn h\u01A1n ng\u01B0\u1EE1ng b\xE1n ch\u1EADm" };
  const err = await patchSpuRules(user.id, { sales: { slowBelow, normalBelow } });
  if (err) return { error: err };
  refreshSpu();
  return { ok: true, message: "\u0110\xE3 l\u01B0u quy t\u1EAFc ph\xE2n lo\u1EA1i b\xE1n" };
}
async function saveVideoKpiRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  let raw;
  try {
    raw = JSON.parse(String(form.get("rules") ?? "[]"));
  } catch {
    return { error: "\u0110i\u1EC1u ki\u1EC7n kh\xF4ng h\u1EE3p l\u1EC7" };
  }
  const rules = parseRules(raw);
  if (typeof rules === "string") return { error: rules };
  if (rules.some((r) => r.metric === "qty_net" || r.metric === "conversion")) return { error: "Video Win ch\u1EC9 d\xF9ng ch\u1EC9 s\u1ED1 traffic (l\u01B0\u1EE3t xem, ng\u01B0\u1EDDi xem, t\u01B0\u01A1ng t\xE1c\u2026): s\u1ED1 b\xE1n kh\xF4ng t\xEDnh \u0111\u01B0\u1EE3c cho t\u1EEBng video" };
  const err = await patchSpuRules(user.id, { video: { rules, match: form.get("match") === "any" ? "any" : "all" } });
  if (err) return { error: err };
  refreshSpu();
  bust(TAG.handoffs);
  for (const p of ["/sample-push", "/sample-push/overview", "/rnd-library"]) revalidatePath(p);
  return { ok: true, message: "\u0110\xE3 l\u01B0u" };
}
async function saveCommercialRulesRaw(_, form) {
  const user = await requireActionUser(["admin"]);
  if (form.get("intent") === "reset") {
    const { error: error2 } = await sb.core().from("settings").delete().eq("key", COMMERCIAL_RULES_KEY);
    if (error2) return { error: error2.message };
    for (const p of ["/kpi", "/rnd"]) revalidatePath(p);
    return { ok: true, message: "\u0110\xE3 kh\xF4i ph\u1EE5c ng\u01B0\u1EE1ng m\u1EB7c \u0111\u1ECBnh" };
  }
  const keys = ["opsRatePct", "minMarginPct", "maxBreakEvenDays", "maxReturnPct", "safetyDays", "defaultLeadDays", "minDataDays", "minDataQty"];
  const v = {};
  for (const k of keys) {
    const n = int(form, k);
    if (n === null) return { error: "M\u1ECDi \xF4 ph\u1EA3i l\xE0 s\u1ED1 nguy\xEAn t\u1EEB 0 tr\u1EDF l\xEAn" };
    v[k] = n;
  }
  if (v.opsRatePct > 100 || v.minMarginPct > 100 || v.maxReturnPct > 100) return { error: "C\xE1c t\u1EC9 l\u1EC7 % t\u1ED1i \u0111a 100" };
  if (v.maxBreakEvenDays < 1) return { error: "Th\u1EDDi gian ho\xE0 v\u1ED1n t\u1ED1i \u0111a ph\u1EA3i t\u1EEB 1 ng\xE0y" };
  const { error } = await sb.core().from("settings").upsert({ key: COMMERCIAL_RULES_KEY, value: v, updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() });
  if (error) return { error: error.message };
  for (const p of ["/kpi", "/rnd"]) revalidatePath(p);
  return { ok: true, message: "\u0110\xE3 l\u01B0u ng\u01B0\u1EE1ng \u0111\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1" };
}
async function saveDefaultKpi(prev, form) {
  return viaNest("KPI", "saveDefaultKpi", [prev, form], () => logged("settings_kpi", ["admin"], () => saveDefaultKpiRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa KPI m\u1EB7c \u0111\u1ECBnh \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa KPI m\u1EB7c \u0111\u1ECBnh"));
}
async function saveWindowDays(prev, form) {
  return viaNest("KPI", "saveWindowDays", [prev, form], () => logged("settings_window", ["admin"], () => saveWindowDaysRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa c\u1EEDa s\u1ED5 test \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa c\u1EEDa s\u1ED5 test"));
}
async function saveWinRules(prev, form) {
  return viaNest("KPI", "saveWinRules", [prev, form], () => logged("settings_win", ["admin"], () => saveWinRulesRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa quy t\u1EAFc Win \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa quy t\u1EAFc Win"));
}
async function saveStockRules(prev, form) {
  return viaNest("KPI", "saveStockRules", [prev, form], () => logged("settings_stock", ["admin"], () => saveStockRulesRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa ph\xE2n lo\u1EA1i b\xE1n \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa ph\xE2n lo\u1EA1i b\xE1n"));
}
async function saveVideoKpi(prev, form) {
  return viaNest("KPI", "saveVideoKpi", [prev, form], () => logged("settings_video", ["admin"], () => saveVideoKpiRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa KPI video \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa KPI video"));
}
async function saveCommercialRules(prev, form) {
  return viaNest("KPI", "saveCommercialRules", [prev, form], () => logged("settings_commercial", ["admin"], () => saveCommercialRulesRaw(prev, form), (r) => r.message ? `\u0110\xE3 s\u1EEDa \u0111\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1 \xB7 ${r.message}` : "\u0110\xE3 s\u1EEDa \u0111\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1"));
}

// src/app/(dash)/kpi/video-actions.ts
init_next_cache();
init_session_worker();
init_api_videos();
init_system_log();
async function syncVideosNow() {
  const user = await requireActionUser(["admin", "rnd"]);
  const r = await runApiVideoSync(void 0, actorOf(user));
  for (const p of ["/kpi", "/spu", "/posts", "/rnd/dashboard"]) revalidatePath(p);
  return r.ok ? { ok: true, results: r.results } : { error: r.error, results: r.results };
}

// src/app/(dash)/kpi/youtube-actions.ts
init_next_cache();
init_session_worker();
init_admin();
init_cache_tags();
init_api2();
init_youtube();
async function addYouTubeChannels(input) {
  await requireActionUser(["admin", "rnd"]);
  if (!youtubeConfigured()) return { error: "Ch\u01B0a c\u1EA5u h\xECnh YOUTUBE_API_KEY (.env.local v\xE0 Vercel)" };
  const items = [...new Set(String(input ?? "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean))].slice(0, 50);
  if (!items.length) return { error: "Nh\u1EADp \xEDt nh\u1EA5t m\u1ED9t k\xEAnh (ID UC\u2026, @handle ho\u1EB7c link)" };
  const lines = [];
  for (const it of items) {
    try {
      const c = await resolveChannel(it);
      const { error } = await sb.social().from("channels").upsert({
        id: `yt:${c.id}`,
        platform: "youtube",
        name: c.title,
        username: c.handle,
        followers_count: c.subscribers,
        is_active: true,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      }, { ignoreDuplicates: false });
      if (error) throw new Error(error.message);
      lines.push({ ok: true, text: `\u2713 ${c.title}${c.handle ? ` (${c.handle})` : ""}${c.subscribers !== null ? ` \xB7 ${c.subscribers.toLocaleString("vi-VN")} ng\u01B0\u1EDDi \u0111\u0103ng k\xFD` : ""}` });
    } catch (e) {
      lines.push({ ok: false, text: `\u2717 ${it}: ${e instanceof Error ? e.message : "l\u1ED7i"}` });
    }
  }
  bust(TAG.channels);
  revalidatePath("/team");
  revalidatePath("/kpi");
  return { ok: lines.some((l) => l.ok), lines };
}
async function syncYouTubeNow() {
  await requireActionUser(["admin", "rnd"]);
  if (!youtubeConfigured()) return { error: "Ch\u01B0a c\u1EA5u h\xECnh YOUTUBE_API_KEY (.env.local v\xE0 Vercel)" };
  const channels = await activeYouTube();
  if (!channels.length) return { error: "Ch\u01B0a c\xF3 k\xEAnh YouTube n\xE0o \u2014 th\xEAm k\xEAnh tr\u01B0\u1EDBc" };
  const { extractHashtags: extractHashtags2, retagPosts: retagPosts2 } = await Promise.resolve().then(() => (init_sync(), sync_exports));
  const lines = [];
  for (const ch of channels) {
    try {
      const r = await syncYouTubeChannel(ch, 30, extractHashtags2);
      await sb.social().from("channels").update({ last_synced_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", ch.id);
      lines.push({ ok: true, text: `\u2713 ${ch.name}: ${r.posts} video` });
    } catch (e) {
      lines.push({ ok: false, text: `\u2717 ${ch.name}: ${e instanceof Error ? e.message : "l\u1ED7i"}` });
    }
  }
  try {
    await retagPosts2();
  } catch (e) {
    lines.push({ ok: false, text: `\u2717 T\xE1ch hashtag: ${e instanceof Error ? e.message : "l\u1ED7i"}` });
  }
  bust(TAG.sync, TAG.spuData);
  for (const p of ["/posts", "/spu", "/kpi", "/rnd/dashboard", "/team"]) revalidatePath(p);
  return { ok: lines.some((l) => l.ok), lines };
}

// src/app/(dash)/kpi/video-build-actions.ts
init_session_worker();
init_video_daily();
var fmt = (n) => typeof n === "number" ? n.toLocaleString("vi-VN") : String(n ?? "\u2014");
async function buildVideoTable(mode) {
  await requireActionUser(["admin"]);
  const r = await refreshVideoDaily({ full: mode === "full" });
  if (!r.ok) return { error: r.error ?? "L\u1ED7i kh\xF4ng r\xF5" };
  const daily = r.daily;
  const fact = Array.isArray(r.fact) ? r.fact.at(-1) : r.fact;
  return { ok: true, title: mode === "full" ? "\u0110\xE3 d\u1EF1ng \u0111\u1EA7y \u0111\u1EE7" : "\u0110\xE3 n\u1EA1p t\u0103ng d\u1EA7n", lines: [`B\u1EA3ng b\xE0i video: ${fmt(fact?.rows)} d\xF2ng`, `B\u1EA3ng theo ng\xE0y: ${fmt(daily?.rows)} d\xF2ng`, `M\u1EA5t ${(r.ms / 1e3).toFixed(1)} gi\xE2y`] };
}
async function compareVideoTable() {
  await requireActionUser(["admin"]);
  const c = await checkVideoDaily();
  if (c.error) return { error: c.error };
  return {
    ok: c.ok,
    title: c.ok ? "KH\u1EDAP v\u1EDBi b\u1EA3ng c\u0169" : "C\xD3 L\u1EC6CH so v\u1EDBi b\u1EA3ng c\u0169",
    lines: [
      `D\xF2ng: c\u0169 ${fmt(c.old_rows)} \xB7 m\u1EDBi (trong danh s\xE1ch SPU) ${fmt(c.new_rows_in_summary)}`,
      `Video: c\u0169 ${fmt(c.old_videos)} \xB7 m\u1EDBi ${fmt(c.new_videos_in_summary)}`,
      `Ch\u1EC9 c\xF3 \u1EDF b\u1EA3ng c\u0169: ${fmt(c.only_old)} \xB7 ch\u1EC9 c\xF3 \u1EDF b\u1EA3ng m\u1EDBi: ${fmt(c.only_new)} \xB7 l\u1EC7ch s\u1ED1 video: ${fmt(c.diff_videos)} \xB7 l\u1EC7ch l\u01B0\u1EE3t xem: ${fmt(c.diff_rows)}`,
      `D\xF2ng c\u1EE7a m\xE3 ngo\xE0i danh s\xE1ch SPU (m\xE3 test, R&D\u2026, kh\xF4ng ph\u1EA3i l\u1ED7i): ${fmt(c.extra_codes_rows)}`
    ]
  };
}

// src/app/(dash)/kpi/image-actions.ts
init_next_cache();
init_session_worker();
init_admin();

// src/lib/product-image-import.ts
init_server_only();
var XLSX = __toESM(require("xlsx"));

// src/lib/product-grid.ts
init_spu_code();
var norm = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var SKU_ALIASES = ["ma sku", "sku", "ma phien ban", "ma hang", "ma spu", "spu", "ma sp", "ma san pham", "ma"];
var VARIANT_IMG = ["anh phien ban", "hinh phien ban", "image variant"];
var MAIN_IMG = ["anh dai dien", "anh", "hinh anh", "link anh", "url anh", "anh san pham", "image", "image url", "image src", "hinh"];
var PRODUCT_ID = ["id san pham", "product id", "id sp"];
var PRODUCT_NAME = ["ten san pham", "ten sp", "san pham", "title", "name"];
var findCol = (headers, aliases) => {
  for (const a of aliases) {
    const i = headers.indexOf(a);
    if (i >= 0) return i;
  }
  return -1;
};
function parseProductGrids(sheets) {
  for (const { name: sheet, grid } of sheets) {
    let h = -1, headers = [];
    for (let i = 0; i < Math.min(grid.length, 15); i++) {
      const hs = (grid[i] ?? []).map(norm);
      if (findCol(hs, SKU_ALIASES) >= 0 && (findCol(hs, VARIANT_IMG) >= 0 || findCol(hs, MAIN_IMG) >= 0)) {
        h = i;
        headers = hs;
        break;
      }
    }
    if (h < 0) continue;
    const cSku = findCol(headers, SKU_ALIASES), cVar = findCol(headers, VARIANT_IMG), cMain = findCol(headers, MAIN_IMG);
    const cId = findCol(headers, PRODUCT_ID), cName = findCol(headers, PRODUCT_NAME);
    const items = [];
    const nameOfProduct = /* @__PURE__ */ new Map();
    let total = 0, bad = 0, lastName = "";
    for (const row of grid.slice(h + 1)) {
      const sku = String(row[cSku] ?? "").trim();
      if (!sku) continue;
      total++;
      const pid = cId >= 0 ? String(row[cId] ?? "").trim() : "";
      const nm = cName >= 0 ? String(row[cName] ?? "").trim() : "";
      if (nm) {
        lastName = nm;
        if (pid) nameOfProduct.set(pid, nm);
      }
      const raw = String((cVar >= 0 ? row[cVar] : "") || "").trim() || (cMain >= 0 ? String(row[cMain] ?? "").trim() : "");
      let url = raw;
      if (url && (!/^https?:\/\//i.test(url) || url.length > 1e3)) {
        bad++;
        url = "";
      }
      items.push({ sku, productId: pid, name: nm || (pid ? nameOfProduct.get(pid) ?? "" : lastName), url });
    }
    for (const it of items) if (!it.name && it.productId) it.name = nameOfProduct.get(it.productId) ?? "";
    return { items, totalRows: total, badLinks: bad, hasProductId: cId >= 0, headers: headers.filter(Boolean), missing: [], sheet };
  }
  const first = sheets[0]?.grid[0] ?? [];
  return { items: [], totalRows: 0, badLinks: 0, hasProductId: false, headers: first.map(String).filter(Boolean), missing: ["M\xE3 SKU / M\xE3 SPU", "\u1EA2nh \u0111\u1EA1i di\u1EC7n ho\u1EB7c \u1EA2nh phi\xEAn b\u1EA3n (link \u1EA3nh)"], sheet: sheets[0]?.name ?? "" };
}
var words2 = (n) => new Set(norm(n.replace(/^(\s*[(\[][^)\]]*[)\]])+\s*/, "")).split(" ").filter((w) => w && !/^\d+(mm|li|cm|k)?$/.test(w) && !/^(hk|3d)\d+$/.test(w) && w !== "s925"));
var sameProduct = (a, b) => {
  const x = words2(a), y = words2(b);
  if (!x.size || !y.size) return true;
  let hit = 0;
  for (const w of x) if (y.has(w)) hit++;
  return hit / Math.min(x.size, y.size) > 0.5;
};
function detectSplits(items) {
  const byCode = /* @__PURE__ */ new Map();
  for (const it of items) {
    const c = spuOf(it.sku);
    if (c) (byCode.get(c) ?? byCode.set(c, []).get(c)).push(it);
  }
  const out = [];
  for (const [code, list] of byCode) {
    const base = list.filter((i) => i.sku.toUpperCase() === code);
    const num3 = list.filter((i) => new RegExp(`^${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-\\d{1,2}$`, "i").test(i.sku));
    if (!base.length || !num3.length) continue;
    const baseIds = new Set(base.map((i) => i.productId).filter(Boolean));
    if (!baseIds.size || num3.some((i) => !i.productId || baseIds.has(i.productId))) continue;
    const baseName = base[0].name, splitName = num3[0].name;
    if (sameProduct(baseName, splitName)) continue;
    out.push({ code, newCode: `${code}X`, skus: num3.map((i) => i.sku.toUpperCase()), baseName, splitName });
  }
  return out;
}
var skuRank = (sku, code, name) => /-C\d+/.test(sku) || /^\s*[(\[]\s*che\s*tac/i.test(norm(name)) ? 3 : sku === code ? 0 : /-00(-|$)/.test(sku) ? 1 : 2;
function imageRows(items, overrides) {
  const best = /* @__PURE__ */ new Map();
  const bestName = /* @__PURE__ */ new Map();
  const spus = /* @__PURE__ */ new Set();
  for (const it of items) {
    const code = overrides.get(it.sku.toUpperCase()) ?? spuOf(it.sku);
    if (!code) continue;
    spus.add(code);
    const up = it.sku.toUpperCase();
    const rank = skuRank(up, code, it.name);
    if (it.name) {
      const n = bestName.get(code);
      if (!n || rank < n.rank) bestName.set(code, { name: it.name.trim().slice(0, 300), rank });
    }
    if (!it.url) continue;
    const cur = best.get(code);
    if (!cur || rank < cur.rank) best.set(code, { url: it.url, sku: it.sku, rank });
  }
  const rows = [...spus].flatMap((code) => {
    const img = best.get(code), nm = bestName.get(code);
    return img || nm ? [{ code, url: img?.url ?? null, name: nm?.name ?? null, sku: img?.sku ?? "" }] : [];
  });
  const withImage = rows.filter((r) => r.url).length;
  return { rows, spus: spus.size, withImage, withoutImage: spus.size - withImage, withName: rows.filter((r) => r.name).length };
}

// src/lib/product-image-import.ts
function parseProductImages(buf) {
  const wb = XLSX.read(buf, { type: "buffer", cellDates: false });
  return parseProductGrids(wb.SheetNames.map((name) => ({ name, grid: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "", raw: true }) })));
}

// src/app/(dash)/kpi/image-actions.ts
init_sku_overrides();
init_spu_data();
init_system_log();
var MAX_BYTES2 = 4 * 1024 * 1024;
var missingTable = (e, name) => !!e && new RegExp(name).test(e.message ?? "") && /relation|schema cache|does not exist/i.test(e.message ?? "");
async function persist(fileName, splits, makeRows, meta) {
  const db = sb.sales();
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const overrides = await loadSkuOverrides();
  let splitWarning;
  if (splits.length) {
    const rows = splits.flatMap((g) => g.skus.map((sku) => ({ sku, spu_code: g.newCode, reason: `${g.code} (${g.baseName.slice(0, 60)}) \u2260 ${g.splitName.slice(0, 60)}`, updated_at: now4 })));
    const { error } = await db.from("sku_spu_overrides").upsert(rows, { onConflict: "sku" });
    if (error) {
      splitWarning = missingTable(error, "sku_spu_overrides") ? "Ch\u01B0a ch\u1EA1y migration 050 trong Supabase n\xEAn ch\u01B0a t\xE1ch \u0111\u01B0\u1EE3c SPU b\u1ECB g\u1ED9p nh\u1EA7m" : `Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c danh s\xE1ch t\xE1ch m\xE3: ${error.message}`;
    } else {
      for (const r of rows) overrides.set(r.sku, r.spu_code);
      for (const g of splits) {
        for (let i = 0; i < g.skus.length; i += 100) {
          const part = g.skus.slice(i, i + 100);
          for (const t of ["inventory_skus", "inventory_stock", "imported_order_lines"]) {
            const { error: e2 } = await db.from(t).update({ code: g.newCode }).in("sku", part);
            if (e2 && !missingTable(e2, t)) splitWarning = `\u0110\xE3 l\u01B0u danh s\xE1ch t\xE1ch m\xE3 nh\u01B0ng ch\u01B0a \u0111\u1ED5i \u0111\u01B0\u1EE3c m\xE3 \u1EDF b\u1EA3ng ${t}: ${e2.message}`;
          }
        }
      }
    }
  }
  const img = makeRows(overrides);
  for (let i = 0; i < img.rows.length; i += 1e3) {
    const { error } = await db.from("spu_images").upsert(
      img.rows.slice(i, i + 1e3).map((r) => ({ code: r.code, image_url: r.url, name: r.name, sku: r.sku || null, updated_at: now4 })),
      { onConflict: "code" }
    );
    if (error) return { error: missingTable(error, "spu_images") ? "Ch\u01B0a ch\u1EA1y migration 049 trong Supabase (b\u1EA3ng \u1EA3nh s\u1EA3n ph\u1EA9m ch\u01B0a c\xF3)" : /name|image_url/.test(error.message) ? "Ch\u01B0a ch\u1EA1y migration 054 trong Supabase (t\xEAn s\u1EA3n ph\u1EA9m theo SPU)" : `Ghi \u1EA3nh l\u1ED7i: ${error.message}` };
  }
  invalidateSpuRows();
  for (const p of ["/kpi", "/spu", "/rnd/dashboard", "/posts"]) revalidatePath(p);
  return {
    ok: true,
    file: fileName,
    saved: img.withImage,
    names: img.withName,
    spus: img.spus,
    withoutImage: img.withoutImage,
    badLinks: meta.badLinks,
    totalRows: meta.totalRows,
    splits: splits.map((g) => ({ code: g.code, newCode: g.newCode, skus: g.skus.length })),
    splitWarning
  };
}
async function importProductImagesRaw(_, form) {
  await requireActionUser(["admin", "rnd"]);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Ch\u1ECDn file danh s\xE1ch s\u1EA3n ph\u1EA9m (.xlsx, .xls ho\u1EB7c .csv)" };
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return { error: "Ch\u1EC9 nh\u1EADn file .xlsx, .xls ho\u1EB7c .csv" };
  if (file.size > MAX_BYTES2) return { error: "File qu\xE1 l\u1EDBn \u0111\u1EC3 g\u1EEDi l\xEAn (t\u1ED1i \u0111a 4 MB) \u2014 h\xE3y ch\u1ECDn l\u1EA1i file: file l\u1EDBn \u0111\u01B0\u1EE3c \u0111\u1ECDc ngay tr\xEAn m\xE1y b\u1EA1n" };
  let parsed;
  try {
    parsed = parseProductImages(Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file \u2014 ki\u1EC3m tra file c\xF3 \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng Excel / CSV kh\xF4ng" };
  }
  if (parsed.missing.length) return { error: `Thi\u1EBFu c\u1ED9t: ${parsed.missing.join(" \xB7 ")}. C\xE1c c\u1ED9t t\xECm th\u1EA5y trong file: ${parsed.headers.join(", ") || "(kh\xF4ng c\xF3)"}` };
  if (!parsed.items.some((i) => i.url)) return { error: `Kh\xF4ng c\xF3 d\xF2ng n\xE0o c\xF3 link \u1EA3nh h\u1EE3p l\u1EC7 (\u0111\u1ECDc ${parsed.totalRows} d\xF2ng, ${parsed.badLinks} link kh\xF4ng h\u1EE3p l\u1EC7)` };
  return persist(file.name, detectSplits(parsed.items), (ov) => imageRows(parsed.items, ov), { totalRows: parsed.totalRows, badLinks: parsed.badLinks });
}
async function importProductImagesParsedRaw({ fileName, payload }) {
  await requireActionUser(["admin", "rnd"]);
  let d;
  try {
    d = JSON.parse(payload);
  } catch {
    return { error: "D\u1EEF li\u1EC7u g\u1EEDi l\xEAn kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c \u2014 th\u1EED l\u1EA1i" };
  }
  if (!Array.isArray(d.rows) || !Array.isArray(d.splits) || d.rows.length > 6e4 || d.splits.length > 5e3) return { error: "D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7 ho\u1EB7c qu\xE1 l\u1EDBn" };
  const clean = (x, n) => String(x ?? "").trim().slice(0, n);
  const rows = d.rows.map((r) => ({ code: clean(r.code, 100).toUpperCase(), url: r.url && /^https?:\/\//i.test(String(r.url)) ? clean(r.url, 1e3) : null, name: r.name ? clean(r.name, 300) : null, sku: clean(r.sku, 100) })).filter((r) => r.code && (r.url || r.name));
  const splits = d.splits.map((g) => ({ code: clean(g.code, 100).toUpperCase(), newCode: clean(g.newCode, 100).toUpperCase(), skus: (g.skus ?? []).map((s) => clean(s, 100).toUpperCase()).filter(Boolean), baseName: clean(g.baseName, 200), splitName: clean(g.splitName, 200) })).filter((g) => g.code && g.newCode === `${g.code}X` && g.skus.length);
  const withImage = rows.filter((r) => r.url).length;
  return persist(fileName.slice(0, 200), splits, () => ({ rows, spus: Number(d.spus) || rows.length, withImage, withoutImage: Number(d.withoutImage) || 0, withName: rows.filter((r) => r.name).length }), { totalRows: Number(d.totalRows) || 0, badLinks: Number(d.badLinks) || 0 });
}
var sumImg = (r) => `${r.file ?? ""} \xB7 ${(r.spus ?? 0).toLocaleString("vi-VN")} SPU, ${(r.saved ?? 0).toLocaleString("vi-VN")} c\xF3 \u1EA3nh${r.splits?.length ? `, t\xE1ch ${r.splits.length} SPU tr\xF9ng m\xE3` : ""}`;
var detImg = (r) => ({ file: r.file, spus: r.spus, withImage: r.saved, names: r.names, withoutImage: r.withoutImage, badLinks: r.badLinks, splits: r.splits?.length ?? 0 });
async function importProductImages(prev, form) {
  return logged("import_images", ["admin", "rnd"], () => importProductImagesRaw(prev, form), sumImg, detImg);
}
async function importProductImagesParsed(arg) {
  return logged("import_images", ["admin", "rnd"], () => importProductImagesParsedRaw(arg), sumImg, detImg);
}

// src/app/(dash)/kpi/receipt-actions.ts
init_next_cache();
init_session_worker();
init_admin();

// src/lib/receipt-import.ts
init_server_only();
var XLSX2 = __toESM(require("xlsx"));
var norm2 = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var ALIAS = {
  po: ["ma don nhap", "ma don", "so don nhap"],
  date: ["ngay nhap", "ngay nhap kho", "ngay nhan"],
  status: ["trang thai nhap", "trang thai"],
  supplier: ["ten nha cung cap", "nha cung cap", "ncc"],
  sku: ["ma sku", "sku", "ma phien ban", "ma hang"],
  qty: ["sl nhap", "so luong nhap", "so luong", "sl"]
};
var find = (hs, names) => {
  for (const n of names) {
    const i = hs.indexOf(n);
    if (i >= 0) return i;
  }
  return -1;
};
function toDate(v) {
  if (v === null || v === void 0 || v === "") return null;
  if (typeof v === "number" && v > 2e4 && v < 8e4) return new Date(Math.round(Math.floor(v) - 25569) * 86400 * 1e3).toISOString().slice(0, 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}
function parseReceipts(buf) {
  const wb = XLSX2.read(buf, { type: "buffer", cellDates: false });
  const empty = { rows: [], pending: 0, skipped: 0, from: null, to: null };
  for (const sheet of wb.SheetNames) {
    const grid = XLSX2.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: "", raw: true });
    let h = -1, hs = [];
    for (let i = 0; i < Math.min(grid.length, 20); i++) {
      const cand = (grid[i] ?? []).map(norm2);
      if (find(cand, ALIAS.po) >= 0 && find(cand, ALIAS.sku) >= 0 && find(cand, ALIAS.qty) >= 0 && find(cand, ALIAS.date) >= 0) {
        h = i;
        hs = cand;
        break;
      }
    }
    if (h < 0) continue;
    const c = { po: find(hs, ALIAS.po), date: find(hs, ALIAS.date), status: find(hs, ALIAS.status), supplier: find(hs, ALIAS.supplier), sku: find(hs, ALIAS.sku), qty: find(hs, ALIAS.qty) };
    const seq = /* @__PURE__ */ new Map();
    const rows = [];
    let pending = 0, skipped = 0;
    for (const r of grid.slice(h + 1)) {
      const po = String(r[c.po] ?? "").trim(), sku = String(r[c.sku] ?? "").trim().toUpperCase();
      if (!po && !sku) continue;
      const status = c.status >= 0 ? norm2(r[c.status]) : "da nhap";
      if (/chua nhap|huy/.test(status)) {
        pending++;
        continue;
      }
      const date = toDate(r[c.date]), qty = Math.round(Number(String(r[c.qty] ?? "").replace(/[^\d.-]/g, "")));
      if (!po || !sku || !date || !Number.isFinite(qty) || qty <= 0) {
        skipped++;
        continue;
      }
      const k = `${po}|${sku}`, n = (seq.get(k) ?? 0) + 1;
      seq.set(k, n);
      rows.push({ po, sku, seq: n, receivedOn: date, qty, supplier: c.supplier >= 0 ? String(r[c.supplier] ?? "").trim().slice(0, 200) || null : null });
    }
    const dates = rows.map((x) => x.receivedOn).sort();
    return { rows, pending, skipped, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null, headers: hs.filter(Boolean), missing: [], sheet };
  }
  const first = XLSX2.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]] ?? {}, { header: 1, defval: "", raw: true }).slice(0, 8).flat().map(String).filter(Boolean);
  return { ...empty, headers: first, missing: ["M\xE3 \u0111\u01A1n nh\u1EADp", "Ng\xE0y nh\u1EADp", "M\xE3 SKU", "SL nh\u1EADp"], sheet: wb.SheetNames[0] ?? "" };
}

// src/app/(dash)/kpi/receipt-actions.ts
init_spu_data();
init_system_log();
var MAX_BYTES3 = 4 * 1024 * 1024;
async function importReceiptsRaw(_, form) {
  const user = await requireActionUser(["admin", "rnd"]);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Ch\u1ECDn file \u0111\u01A1n nh\u1EADp h\xE0ng (.xlsx, .xls ho\u1EB7c .csv)" };
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return { error: "Ch\u1EC9 nh\u1EADn file .xlsx, .xls ho\u1EB7c .csv" };
  if (file.size > MAX_BYTES3) return { error: "File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 4 MB) \u2014 xu\u1EA5t kho\u1EA3ng th\u1EDDi gian ng\u1EAFn h\u01A1n ho\u1EB7c l\u01B0u d\u1EA1ng .xlsx" };
  let parsed;
  try {
    parsed = parseReceipts(Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file \u2014 ki\u1EC3m tra file c\xF3 \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng Excel / CSV kh\xF4ng" };
  }
  if (parsed.missing.length) return { error: `Thi\u1EBFu c\u1ED9t: ${parsed.missing.join(", ")}. C\xE1c \xF4 t\xECm th\u1EA5y \u1EDF \u0111\u1EA7u file: ${parsed.headers.slice(0, 12).join(", ") || "(kh\xF4ng c\xF3)"}` };
  if (!parsed.rows.length) return { error: `Kh\xF4ng c\xF3 l\xF4 "\u0110\xE3 nh\u1EADp" h\u1EE3p l\u1EC7 n\xE0o (${parsed.pending} d\xF2ng ch\u01B0a nh\u1EADp, ${parsed.skipped} d\xF2ng thi\u1EBFu m\xE3 \u0111\u01A1n / SKU / ng\xE0y / s\u1ED1 l\u01B0\u1EE3ng)` };
  const db = sb.sales();
  const missingTable2 = (e) => !!e && /receipt_imports|stock_receipts/.test(e.message ?? "") && /relation|schema cache|does not exist/i.test(e.message ?? "");
  const { data: imp, error: e1 } = await db.from("receipt_imports").insert({
    file_name: file.name.slice(0, 200),
    row_count: parsed.rows.length,
    pending: parsed.pending,
    skipped: parsed.skipped,
    date_from: parsed.from,
    date_to: parsed.to,
    created_by: user.id
  }).select("id").single();
  if (e1) return { error: missingTable2(e1) ? "Ch\u01B0a ch\u1EA1y migration 055 trong Supabase (b\u1EA3ng l\xF4 nh\u1EADp kho ch\u01B0a c\xF3)" : e1.message };
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  for (let i = 0; i < parsed.rows.length; i += 1e3) {
    const { error } = await db.from("stock_receipts").upsert(
      parsed.rows.slice(i, i + 1e3).map((r) => ({ po: r.po, sku: r.sku, seq: r.seq, received_on: r.receivedOn, qty: r.qty, supplier: r.supplier, import_id: imp.id, updated_at: now4 })),
      { onConflict: "po,sku,seq" }
    );
    if (error) return { error: `Ghi l\xF4 nh\u1EADp kho l\u1ED7i: ${error.message}` };
  }
  invalidateSpuRows();
  for (const p of ["/spu", "/kpi", "/rnd/dashboard"]) revalidatePath(p);
  return { ok: true, file: file.name, saved: parsed.rows.length, skus: new Set(parsed.rows.map((r) => r.sku)).size, pending: parsed.pending, skipped: parsed.skipped, from: parsed.from, to: parsed.to };
}
async function importReceipts(prev, form) {
  return logged(
    "import_receipts",
    ["admin", "rnd"],
    () => importReceiptsRaw(prev, form),
    (r) => `${r.file ?? ""} \xB7 ${(r.saved ?? 0).toLocaleString("vi-VN")} l\xF4 nh\u1EADp, ${(r.skus ?? 0).toLocaleString("vi-VN")} SKU${r.from ? `, ${r.from} \u2192 ${r.to}` : ""}`,
    (r) => ({ file: r.file, rows: r.saved, skus: r.skus, pending: r.pending, skipped: r.skipped, from: r.from, to: r.to })
  );
}

// src/app/(dash)/spu/actions.ts
init_next_cache();
var import_node_zlib = require("node:zlib");
init_session_worker();
init_admin();

// src/lib/inventory-import.ts
init_server_only();
var XLSX3 = __toESM(require("xlsx"));

// src/lib/inventory-parse.ts
init_spu_code();
var norm3 = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var COLUMN_ALIASES = {
  code: ["ma spu", "spu", "ma sp", "ma san pham", "sku", "ma hang", "ma"],
  warehouse: ["kho", "ten kho", "kho hang", "ma kho", "dia diem", "dia diem kho"],
  stock: ["ton", "ton kho", "so luong ton", "sl ton", "ton cuoi", "ton hien tai", "so luong", "sl"],
  lastIn: ["ngay nhap", "ngay nhap kho", "ngay nhap gan nhat", "ngay nhap cuoi", "ngay ton"],
  incoming: ["dang ve", "dang ve kho", "hang dang ve"]
};
var COLUMN_LABELS = { code: "M\xE3 SPU", warehouse: "Kho", stock: "T\u1ED3n", lastIn: "Ng\xE0y nh\u1EADp g\u1EA7n nh\u1EA5t (tu\u1EF3 ch\u1ECDn)", incoming: "\u0110ang v\u1EC1 (tu\u1EF3 ch\u1ECDn)" };
var REQUIRED = ["code", "warehouse", "stock"];
function toDate2(v) {
  if (v === null || v === void 0 || v === "") return null;
  if (typeof v === "number" && v > 2e4 && v < 8e4) return new Date(Math.round((v - 25569) * 86400 * 1e3)).toISOString().slice(0, 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const vn = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (vn) return `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}`;
  return null;
}
function parseWide(grid, sheet) {
  for (let i = 1; i < Math.min(15, grid.length); i++) {
    const head = (grid[i] ?? []).map(norm3);
    const stockCols = head.flatMap((h, c) => h === "ton kho" ? [c] : []);
    const skuCol = head.findIndex((h) => h === "sku" || h === "ma sku");
    const nameCol = head.findIndex((h) => h === "san pham" || h === "ten san pham");
    const colOf = (names) => {
      for (const n of names) {
        const k = head.findIndex((h) => h === n);
        if (k >= 0) return k;
      }
      return -1;
    };
    const costCol = colOf(["gia von", "gia von trung binh", "gia nhap", "gia von hien tai"]), priceCol = colOf(["gia ban", "gia ban le", "gia ban le mac dinh", "gia ban buon"]);
    const money3 = (v) => {
      const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, ""));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    };
    if (stockCols.length < 2 || skuCol < 0) continue;
    const above = (grid[i - 1] ?? []).map((c) => String(c ?? "").trim());
    const groups = stockCols.map((c) => {
      let w = above[c];
      for (let k = c; !w && k > c - 5 && k >= 0; k--) w = above[k];
      const inc = head.findIndex((h, k) => k >= c && k < c + 5 && h === "dang ve kho");
      const av = head.findIndex((h, k) => k >= c && k < c + 5 && h === "co the ban");
      return { c, inc, av, name: w || `Kho ${stockCols.indexOf(c) + 1}` };
    });
    const agg = /* @__PURE__ */ new Map();
    const skus = /* @__PURE__ */ new Map();
    let skipped = 0;
    for (const r of grid.slice(i + 1)) {
      const sku = String(r[skuCol] ?? "").trim().toUpperCase();
      if (!sku) continue;
      const code = spuOf(sku);
      if (!code) {
        skipped += 1;
        continue;
      }
      if (!skus.has(sku)) skus.set(sku, { code, name: nameCol >= 0 ? String(r[nameCol] ?? "").trim().slice(0, 200) : "", cost: costCol >= 0 ? money3(r[costCol]) : null, price: priceCol >= 0 ? money3(r[priceCol]) : null });
      for (const g of groups) {
        const st = r[g.c], inc = g.inc >= 0 ? r[g.inc] : 0, avRaw = g.av >= 0 ? r[g.av] : null;
        const stock = typeof st === "number" ? Math.max(0, Math.round(st)) : 0;
        const incoming = typeof inc === "number" ? Math.max(0, Math.round(inc)) : 0;
        const available = g.av >= 0 ? typeof avRaw === "number" ? Math.round(avRaw) : 0 : null;
        if (!stock && !incoming && !available) continue;
        const k = `${sku}\0${g.name}`, cur = agg.get(k);
        if (cur) {
          cur.stock += stock;
          cur.incoming += incoming;
          if (available !== null) cur.available = (cur.available ?? 0) + available;
        } else agg.set(k, { sku, code, warehouse: g.name, stock, lastIn: null, incoming, available });
      }
    }
    return { rows: [...agg.values()], skus: [...skus].map(([sku, v]) => ({ sku, code: v.code, name: v.name, cost: v.cost, price: v.price })), hasCost: costCol >= 0, hasPrice: priceCol >= 0, skipped, headers: (grid[i] ?? []).map((c) => String(c ?? "").trim()).filter(Boolean).slice(0, 6), missing: [], sheet, format: "wide", warehouses: groups.map((g) => g.name) };
  }
  return null;
}
function parseProducts(grid) {
  const raw = (grid[0] ?? []).map((c) => String(c ?? "").trim());
  const head = raw.map(norm3);
  const skuCol = head.indexOf("ma sku");
  const groups = /* @__PURE__ */ new Map();
  raw.forEach((h, i) => {
    const m = h.match(/^(.*)_(Tồn kho|Có thể bán|Đang giao dịch|Đang về kho)$/);
    if (!m) return;
    const g = groups.get(m[1]) ?? { stock: -1, avail: -1, trans: -1, inc: -1 };
    if (m[2] === "T\u1ED3n kho") g.stock = i;
    else if (m[2] === "C\xF3 th\u1EC3 b\xE1n") g.avail = i;
    else if (m[2] === "\u0110ang giao d\u1ECBch") g.trans = i;
    else g.inc = i;
    groups.set(m[1], g);
  });
  if (skuCol < 0 || groups.size < 2) return null;
  const nameCol = head.indexOf("ten san pham"), pidCol = head.indexOf("id san pham"), priceCol = head.indexOf("gia"), costCol = head.indexOf("gia von");
  const money3 = (v) => {
    const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };
  const nameOf = /* @__PURE__ */ new Map();
  for (const r of grid.slice(1)) {
    const pid = pidCol >= 0 ? String(r[pidCol] ?? "").trim() : "";
    const n = nameCol >= 0 ? String(r[nameCol] ?? "").trim() : "";
    if (pid && n && !nameOf.has(pid)) nameOf.set(pid, n);
  }
  const num3 = (v) => {
    if (typeof v === "number") return v;
    const t = String(v ?? "").trim();
    return /^-?[\d.,]+$/.test(t) ? Number(t.replace(/,/g, "")) : null;
  };
  const rows = [];
  const skus = /* @__PURE__ */ new Map();
  let skipped = 0;
  for (const r of grid.slice(1)) {
    const sku = String(r[skuCol] ?? "").trim().toUpperCase();
    if (!sku) continue;
    const code = spuOf(sku);
    if (!code) {
      skipped += 1;
      continue;
    }
    if (skus.has(sku)) continue;
    const pid = pidCol >= 0 ? String(r[pidCol] ?? "").trim() : "";
    const name = nameCol >= 0 && String(r[nameCol] ?? "").trim() || pid && nameOf.get(pid) || "";
    skus.set(sku, { code, name: String(name).slice(0, 200), cost: costCol >= 0 ? money3(r[costCol]) : null, price: priceCol >= 0 ? money3(r[priceCol]) : null });
    for (const [wh, g] of groups) {
      const st = g.stock >= 0 ? num3(r[g.stock]) : null, av = g.avail >= 0 ? num3(r[g.avail]) : null, tr = g.trans >= 0 ? num3(r[g.trans]) : null, inc = g.inc >= 0 ? num3(r[g.inc]) : null;
      const stock = Math.max(0, Math.round(st ?? 0)), incoming = Math.max(0, Math.round(inc ?? 0)), inTransit = Math.max(0, Math.round(tr ?? 0)), available = av === null ? null : Math.round(av);
      if (!stock && !incoming && !inTransit && !available) continue;
      rows.push({ sku, code, warehouse: wh, stock, lastIn: null, incoming, available, inTransit });
    }
  }
  return { rows, skus: [...skus].map(([sku, v]) => ({ sku, code: v.code, name: v.name, cost: v.cost, price: v.price })), hasCost: costCol >= 0, hasPrice: priceCol >= 0, skipped, headers: raw.filter(Boolean).slice(0, 30), missing: [], sheet: "Sheet0", format: "products", warehouses: [...groups.keys()] };
}
function parseInventoryGrid(grid, sheet) {
  const prod = parseProducts(grid);
  if (prod) return prod;
  const wide = parseWide(grid, sheet);
  if (wide) return wide;
  const score = (r) => Object.values(COLUMN_ALIASES).filter((al) => r.some((c) => al.includes(norm3(c)))).length;
  let h = 0;
  for (let i = 0; i < Math.min(10, grid.length); i++) if (score(grid[i]) > score(grid[h])) h = i;
  const head = (grid[h] ?? []).map((c) => String(c ?? "").trim());
  const idx = (col) => head.findIndex((c) => COLUMN_ALIASES[col].includes(norm3(c)));
  const at = { code: idx("code"), warehouse: idx("warehouse"), stock: idx("stock"), lastIn: idx("lastIn"), incoming: idx("incoming") };
  const missing3 = REQUIRED.filter((c) => at[c] < 0).map((c) => COLUMN_LABELS[c]);
  if (missing3.length) return { rows: [], skus: [], skipped: 0, headers: head.filter(Boolean), missing: missing3, sheet, format: "list", warehouses: [] };
  const agg = /* @__PURE__ */ new Map();
  let skipped = 0;
  for (const r of grid.slice(h + 1)) {
    if (!r.some((c) => c !== "" && c !== null)) continue;
    const sku = String(r[at.code] ?? "").trim().toUpperCase();
    const code = spuOf(sku);
    const warehouse = String(r[at.warehouse] ?? "").trim();
    const n = typeof r[at.stock] === "number" ? r[at.stock] : Number(String(r[at.stock] ?? "").replace(/[.\s]/g, "").replace(",", "."));
    if (!sku || !code || !warehouse || !Number.isFinite(n) || n < 0) {
      skipped += 1;
      continue;
    }
    const lastIn = at.lastIn >= 0 ? toDate2(r[at.lastIn]) : null;
    const inc = at.incoming >= 0 ? Math.max(0, Math.round(Number(String(r[at.incoming] ?? "").replace(/[.\s]/g, "").replace(",", ".")) || 0)) : 0;
    const k = `${sku}\0${warehouse}`, cur = agg.get(k);
    if (cur) {
      cur.stock += Math.round(n);
      cur.incoming += inc;
      if (lastIn && (!cur.lastIn || lastIn > cur.lastIn)) cur.lastIn = lastIn;
    } else agg.set(k, { sku, code, warehouse, stock: Math.round(n), lastIn, incoming: inc, available: null });
  }
  return { rows: [...agg.values()], skus: [...new Map([...agg.values()].map((r) => [r.sku, r.code])).entries()].map(([sku, code]) => ({ sku, code })), skipped, headers: head.filter(Boolean), missing: [], sheet, format: "list", warehouses: [...new Set([...agg.values()].map((r) => r.warehouse))] };
}

// src/lib/inventory-import.ts
function parseInventory(buf) {
  const binary = buf[0] === 80 && buf[1] === 75 || buf[0] === 208 && buf[1] === 207;
  const wb = binary ? XLSX3.read(buf, { type: "buffer", cellDates: false }) : XLSX3.read(new TextDecoder("utf-8").decode(buf).replace(/^﻿/, ""), { type: "string", cellDates: false });
  const sheet = wb.SheetNames[0];
  if (!sheet) return { rows: [], skus: [], skipped: 0, headers: [], missing: ["M\xE3 SPU", "Kho", "T\u1ED3n"], sheet: "", format: "list", warehouses: [] };
  return parseInventoryGrid(XLSX3.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: "", raw: true }), sheet);
}

// src/lib/sales-import.ts
init_server_only();
var XLSX4 = __toESM(require("xlsx"));
init_spu_code();
var norm4 = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var SALES_ALIASES = {
  orderId: ["ma don hang", "ma don", "so don hang"],
  date: ["ngay dat hang", "ngay dat", "ngay tao don", "ngay tao"],
  branch: ["chi nhanh", "kho", "kho xuat"],
  source: ["nguon", "kenh ban", "kenh"],
  status: ["trang thai don hang", "trang thai"],
  sku: ["ma sku", "sku", "ma san pham", "ma hang"],
  price: ["gia san pham", "don gia", "gia ban", "gia"],
  qty: ["so luong san pham", "so luong", "sl"],
  tags: ["tags", "tag"],
  staff: ["nhan vien phu trach", "nhan vien", "nguoi phu trach"],
  ship: ["trang thai giao hang", "trang thai van chuyen"],
  ret: ["trang thai tra hang"],
  refund: ["trang thai hoan tra"],
  delivered: ["ngay giao hang thanh cong", "ngay giao thanh cong", "ngay giao hang", "ngay giao"]
};
var SALES_LABELS = { orderId: "M\xE3 \u0111\u01A1n h\xE0ng", date: "Ng\xE0y \u0111\u1EB7t h\xE0ng", sku: "M\xE3 SKU", qty: "S\u1ED1 l\u01B0\u1EE3ng s\u1EA3n ph\u1EA9m" };
var REQUIRED2 = ["orderId", "date", "sku", "qty"];
var money = (v) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, ""));
  return Number.isFinite(n) ? Math.round(n) : 0;
};
function toIso(v) {
  if (v === null || v === void 0 || v === "") return null;
  if (typeof v === "number" && v > 2e4 && v < 8e4) {
    const d = new Date(Math.round((v - 25569) * 86400 * 1e3));
    return `${d.toISOString().slice(0, 10)}T${d.toISOString().slice(11, 16)}:00+07:00`;
  }
  const s = String(v).trim();
  const time = (m2, i) => m2 && m2[i] ? `${m2[i].padStart(2, "0")}:${(m2[i + 1] ?? "00").padStart(2, "0")}` : "00:00";
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T${time(m, 4)}:00+07:00`;
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T${time(m, 4)}:00+07:00`;
  return null;
}
function parseSales(buf) {
  const binary = buf[0] === 80 && buf[1] === 75 || buf[0] === 208 && buf[1] === 207;
  const wb = binary ? XLSX4.read(buf, { type: "buffer", cellDates: false }) : XLSX4.read(new TextDecoder("utf-8").decode(buf).replace(/^﻿/, ""), { type: "string", cellDates: false });
  const sheet = wb.SheetNames[0];
  const empty = { lines: [], skippedInvalid: 0, giftLines: 0, refundLines: 0, otherQty: 0, otherCodes: 0, headers: [], missing: [...REQUIRED2].map((k) => SALES_LABELS[k]), orders: 0, codes: 0, from: null, to: null, qty: 0, cancelledLines: 0 };
  if (!sheet) return empty;
  const grid = XLSX4.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: "", raw: false });
  const score = (r) => Object.values(SALES_ALIASES).filter((al) => r.some((c) => al.includes(norm4(c)))).length;
  let h = 0;
  for (let i = 0; i < Math.min(15, grid.length); i++) if (score(grid[i]) > score(grid[h])) h = i;
  const head = (grid[h] ?? []).map((c) => String(c ?? "").trim());
  const idx = (k) => head.findIndex((c) => SALES_ALIASES[k].includes(norm4(c)));
  const at = { orderId: idx("orderId"), date: idx("date"), branch: idx("branch"), source: idx("source"), status: idx("status"), sku: idx("sku"), price: idx("price"), qty: idx("qty"), tags: idx("tags"), staff: idx("staff"), delivered: idx("delivered"), ship: idx("ship"), ret: idx("ret"), refund: idx("refund") };
  const missing3 = REQUIRED2.filter((k) => at[k] < 0).map((k) => SALES_LABELS[k]);
  if (missing3.length) return { ...empty, headers: head.filter(Boolean), missing: missing3 };
  const lines = [];
  const seen = /* @__PURE__ */ new Map();
  let skippedInvalid = 0, cancelledLines = 0, giftLines = 0, refundLines = 0;
  const orders = /* @__PURE__ */ new Set(), codes = /* @__PURE__ */ new Set();
  for (const r of grid.slice(h + 1)) {
    const orderId = String(r[at.orderId] ?? "").trim();
    const sku = String(r[at.sku] ?? "").trim().toUpperCase();
    if (!orderId && !sku) continue;
    const code = spuOf(sku);
    const orderedAt = toIso(r[at.date]);
    const rawQty = Math.max(0, Math.round(Number(String(r[at.qty] ?? "0").replace(/[^\d.-]/g, "")) || 0));
    const price = at.price >= 0 ? money(r[at.price]) : 0;
    if (!orderId || !orderedAt || !sku) {
      skippedInvalid += 1;
      continue;
    }
    const status = at.status >= 0 ? String(r[at.status] ?? "").trim() || null : null;
    const cancelled2 = /da huy/.test(norm4(status ?? ""));
    const refunded = rawQty === 0 && price > 0 && !cancelled2;
    const qty = refunded ? 1 : rawQty;
    if (refunded) refundLines += 1;
    if (at.price >= 0 && price === 0) giftLines += 1;
    const key2 = `${orderId}|${sku}`, seq = (seen.get(key2) ?? 0) + 1;
    seen.set(key2, seq);
    if (cancelled2) cancelledLines += 1;
    lines.push({
      orderId,
      sku,
      seq,
      code,
      orderedAt,
      qty,
      price,
      status,
      source: at.source >= 0 ? String(r[at.source] ?? "").trim() || null : null,
      branch: at.branch >= 0 ? String(r[at.branch] ?? "").trim() || null : null,
      tags: at.tags >= 0 ? String(r[at.tags] ?? "").trim().slice(0, 1e3) || null : null,
      staff: at.staff >= 0 ? String(r[at.staff] ?? "").trim().slice(0, 200) || null : null,
      returnStatus: at.ret >= 0 ? String(r[at.ret] ?? "").trim().slice(0, 60) || null : null,
      refundStatus: at.refund >= 0 ? String(r[at.refund] ?? "").trim().slice(0, 60) || null : null,
      shipStatus: at.ship >= 0 ? String(r[at.ship] ?? "").trim().slice(0, 60) || null : null,
      deliveredAt: at.delivered >= 0 ? toIso(r[at.delivered]) : null
    });
    orders.add(orderId);
    codes.add(code);
  }
  const days = lines.map((l) => l.orderedAt.slice(0, 10)).sort();
  const cancelled = (l) => /da huy/.test(norm4(l.status ?? ""));
  const counted = lines.filter((l) => !cancelled(l) && l.price > 0);
  const spuLines = counted.filter((l) => isSpuCode(l.code)), otherLines = counted.filter((l) => !isSpuCode(l.code));
  return {
    lines,
    skippedInvalid,
    giftLines,
    refundLines,
    headers: head.filter(Boolean),
    missing: [],
    orders: orders.size,
    codes: new Set(spuLines.map((l) => l.code)).size,
    from: days[0] ?? null,
    to: days[days.length - 1] ?? null,
    qty: spuLines.reduce((n, l) => n + l.qty, 0),
    cancelledLines,
    otherQty: otherLines.reduce((n, l) => n + l.qty, 0),
    otherCodes: new Set(otherLines.map((l) => l.code)).size
  };
}

// src/app/(dash)/spu/actions.ts
init_staff_teams();
init_spu_data();
init_sku_overrides();
init_daily_sales();
init_team_lines();
init_system_log();
init_nest();
var MAX_BYTES4 = 4 * 1024 * 1024;
async function importInventoryRaw(_, form) {
  const user = await requireActionUser(["admin", "rnd"]);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Ch\u1ECDn file t\u1ED3n kho (.xlsx, .xls ho\u1EB7c .csv)" };
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return { error: "Ch\u1EC9 nh\u1EADn file .xlsx, .xls ho\u1EB7c .csv" };
  if (file.size > MAX_BYTES4) return { error: "File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 4 MB) \u2014 l\u01B0u file Excel d\u1EA1ng .xlsx (n\xE9n s\u1EB5n) ho\u1EB7c ch\u1EC9 gi\u1EEF c\xE1c kho c\xF3 h\xE0ng" };
  let parsed;
  try {
    parsed = parseInventory(Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file \u2014 ki\u1EC3m tra file c\xF3 \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng Excel / CSV kh\xF4ng" };
  }
  if (parsed.missing.length) {
    return { error: `Thi\u1EBFu c\u1ED9t b\u1EAFt bu\u1ED9c: ${parsed.missing.join(", ")}. C\xE1c c\u1ED9t t\xECm th\u1EA5y trong file: ${parsed.headers.join(", ") || "(kh\xF4ng c\xF3)"}` };
  }
  if (!parsed.rows.length) return { error: `Kh\xF4ng c\xF3 d\xF2ng h\u1EE3p l\u1EC7 n\xE0o (\u0111\xE3 b\u1ECF qua ${parsed.skipped} d\xF2ng thi\u1EBFu m\xE3 SPU, kho ho\u1EB7c t\u1ED3n kh\xF4ng ph\u1EA3i s\u1ED1)` };
  return saveInventory(parsed, file.name, user.id);
}
async function importInventoryParsedRaw({ fileName, payload }) {
  const user = await requireActionUser(["admin", "rnd"]);
  let parsed;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { error: "D\u1EEF li\u1EC7u g\u1EEDi l\xEAn kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c \u2014 th\u1EED l\u1EA1i" };
  }
  if (!Array.isArray(parsed.rows) || !Array.isArray(parsed.skus) || parsed.skus.length > 6e4 || parsed.rows.length > 12e4) return { error: "D\u1EEF li\u1EC7u t\u1ED3n kho kh\xF4ng h\u1EE3p l\u1EC7 ho\u1EB7c qu\xE1 l\u1EDBn" };
  const clean = (x) => String(x ?? "").trim().toUpperCase().slice(0, 100);
  const num3 = (x) => {
    const n = Math.round(Number(x));
    return Number.isFinite(n) ? n : 0;
  };
  parsed = {
    ...parsed,
    format: parsed.format === "products" ? "products" : "wide",
    headers: [],
    missing: [],
    skipped: num3(parsed.skipped),
    rows: parsed.rows.map((r) => ({ sku: clean(r.sku), code: clean(r.code), warehouse: String(r.warehouse ?? "").trim().slice(0, 100), stock: Math.max(0, num3(r.stock)), lastIn: null, incoming: Math.max(0, num3(r.incoming)), available: r.available === null || r.available === void 0 ? null : num3(r.available), inTransit: Math.max(0, num3(r.inTransit)) })).filter((r) => r.sku && r.code && r.warehouse),
    skus: parsed.skus.map((k) => ({ sku: clean(k.sku), code: clean(k.code), name: String(k.name ?? "").slice(0, 200), cost: k.cost ? num3(k.cost) : null, price: k.price ? num3(k.price) : null })).filter((k) => k.sku && k.code)
  };
  if (!parsed.rows.length) return { error: "Kh\xF4ng c\xF3 d\xF2ng t\u1ED3n kho h\u1EE3p l\u1EC7 n\xE0o" };
  return saveInventory(parsed, fileName.slice(0, 200), user.id);
}
async function saveInventory(parsed, fileName, userId) {
  try {
    return await saveInventoryRows(parsed, fileName, userId);
  } catch (e) {
    console.error("[inventory]", e);
    return { error: `L\u1ED7i khi l\u01B0u t\u1ED3n kho: ${e instanceof Error ? e.message : String(e)}` };
  }
}
async function inBatches(items, size, write) {
  const parts = [];
  for (let i = 0; i < items.length; i += size) parts.push(items.slice(i, i + size));
  for (let i = 0; i < parts.length; i += 4) {
    const res = await Promise.all(parts.slice(i, i + 4).map(write));
    const bad = res.find((r) => r);
    if (bad) return bad;
  }
  return null;
}
async function saveInventoryRows(parsed, fileName, userId) {
  const overrides = await loadSkuOverrides();
  applyOverrides(parsed.rows, overrides);
  applyOverrides(parsed.skus, overrides);
  const db = sb.sales();
  const missingTable2 = (e) => e?.code === "42P01" || e?.code === "PGRST205";
  const { data: imp, error: e1 } = await db.from("inventory_imports").insert({ file_name: fileName.slice(0, 200), row_count: parsed.rows.length, skipped: parsed.skipped, created_by: userId }).select("id").single();
  if (e1) return { error: missingTable2(e1) ? "Ch\u01B0a ch\u1EA1y migration 038 trong Supabase (b\u1EA3ng t\u1ED3n kho ch\u01B0a c\xF3)" : e1.message };
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const stockErr = await inBatches(parsed.rows, 1e3, async (rows) => {
    const part = rows.map((r) => ({ sku: r.sku, code: r.code, warehouse: r.warehouse, stock: r.stock, incoming: r.incoming, available: r.available, in_transit: r.inTransit ?? 0, last_in_date: r.lastIn, import_id: imp.id, updated_at: now4 }));
    let { error } = await db.from("inventory_stock").upsert(part, { onConflict: "sku,warehouse" });
    if (error && /in_transit/.test(error.message)) ({ error } = await db.from("inventory_stock").upsert(part.map((r) => {
      const { in_transit: t0, ...rest } = r;
      void t0;
      return rest;
    }), { onConflict: "sku,warehouse" }));
    if (error && /available/.test(error.message)) ({ error } = await db.from("inventory_stock").upsert(part.map((r) => {
      const { available: a0, ...rest } = r;
      void a0;
      return rest;
    }), { onConflict: "sku,warehouse" }));
    if (error) return { error: /incoming/.test(error.message) ? "Ch\u01B0a ch\u1EA1y migration 042 trong Supabase (c\u1ED9t h\xE0ng \u0111ang v\u1EC1 ch\u01B0a c\xF3)" : `Ghi t\u1ED3n kho l\u1ED7i: ${error.message}` };
    return null;
  });
  if (stockErr) return stockErr;
  const skuErr = await inBatches(parsed.skus, 1e3, async (part) => {
    let { error } = await db.from("inventory_skus").upsert(part.map((k) => ({ sku: k.sku, code: k.code, name: k.name || null, ...parsed.hasCost ? { cost_price: k.cost ?? null } : {}, ...parsed.hasPrice ? { sale_price: k.price ?? null } : {}, import_id: imp.id, updated_at: now4 })), { onConflict: "sku" });
    if (error && /cost_price|sale_price/.test(error.message)) ({ error } = await db.from("inventory_skus").upsert(part.map((k) => ({ sku: k.sku, code: k.code, name: k.name || null, import_id: imp.id, updated_at: now4 })), { onConflict: "sku" }));
    if (error && /name/.test(error.message)) ({ error } = await db.from("inventory_skus").upsert(part.map((k) => ({ sku: k.sku, code: k.code, import_id: imp.id, updated_at: now4 })), { onConflict: "sku" }));
    if (error) return { error: /inventory_skus|sku/.test(error.message) ? "Ch\u01B0a ch\u1EA1y migration 043 trong Supabase (t\u1ED3n kho theo SKU ch\u01B0a c\xF3)" : `Ghi danh s\xE1ch SKU l\u1ED7i: ${error.message}` };
    return null;
  });
  if (skuErr) return skuErr;
  const { error: e3 } = await db.from("inventory_stock").delete().or(`import_id.is.null,import_id.neq.${imp.id}`);
  if (e3) return { error: `\u0110\xE3 ghi t\u1ED3n kho nh\u01B0ng ch\u01B0a d\u1ECDn \u0111\u01B0\u1EE3c d\xF2ng c\u0169: ${e3.message}` };
  await db.from("inventory_skus").delete().or(`import_id.is.null,import_id.neq.${imp.id}`);
  invalidateSpuRows();
  revalidatePath("/spu");
  return {
    ok: true,
    imported: parsed.rows.length,
    skipped: parsed.skipped,
    warehouses: new Set(parsed.rows.map((r) => r.warehouse)).size,
    file: fileName,
    stock: parsed.rows.reduce((n, r) => n + r.stock, 0),
    incoming: parsed.rows.reduce((n, r) => n + r.incoming, 0),
    spus: new Set(parsed.skus.map((k) => k.code)).size,
    skus: parsed.skus.length,
    wide: parsed.format === "wide"
  };
}
async function importSalesRaw(_, form) {
  const user = await requireActionUser(["admin", "rnd"]);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Ch\u1ECDn file chi ti\u1EBFt \u0111\u01A1n h\xE0ng (.csv, .xlsx ho\u1EB7c .xls)" };
  if (!/\.(xlsx|xls|csv|csv\.gz)$/i.test(file.name)) return { error: "Ch\u1EC9 nh\u1EADn file .csv, .xlsx ho\u1EB7c .xls" };
  if (file.size > MAX_BYTES4) return { error: "File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 4 MB) \u2014 xu\u1EA5t theo t\u1EEBng ng\xE0y / t\u1EEBng tu\u1EA7n r\u1ED3i nh\u1EADp l\u1EA7n l\u01B0\u1EE3t (nh\u1EADp nhi\u1EC1u file kh\xF4ng b\u1ECB tr\xF9ng)" };
  let parsed;
  try {
    let buf = Buffer.from(await file.arrayBuffer());
    if (/\.gz$/i.test(file.name)) buf = (0, import_node_zlib.gunzipSync)(buf, { maxOutputLength: 80 * 1024 * 1024 });
    parsed = parseSales(buf);
  } catch {
    return { error: "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file \u2014 ki\u1EC3m tra file c\xF3 \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng CSV / Excel kh\xF4ng" };
  }
  if (parsed.missing.length) return { error: `Thi\u1EBFu c\u1ED9t b\u1EAFt bu\u1ED9c: ${parsed.missing.join(", ")}. C\xE1c c\u1ED9t t\xECm th\u1EA5y trong file: ${parsed.headers.join(", ") || "(kh\xF4ng c\xF3)"}` };
  if (!parsed.lines.length) return { error: `Kh\xF4ng c\xF3 d\xF2ng h\u1EE3p l\u1EC7 n\xE0o (${parsed.skippedInvalid} d\xF2ng thi\u1EBFu m\xE3 \u0111\u01A1n, ng\xE0y \u0111\u1EB7t ho\u1EB7c m\xE3 SKU)` };
  applyOverrides(parsed.lines, await loadSkuOverrides());
  const db = sb.sales();
  const missingTable2 = (e) => e?.code === "42P01" || e?.code === "PGRST205";
  const { data: imp, error: e1 } = await db.from("sales_imports").insert({
    file_name: file.name.slice(0, 200),
    row_count: parsed.lines.length,
    skipped: parsed.skippedInvalid,
    date_from: parsed.from,
    date_to: parsed.to,
    created_by: user.id
  }).select("id").single();
  if (e1) return { error: missingTable2(e1) ? "Ch\u01B0a ch\u1EA1y migration 041 trong Supabase (b\u1EA3ng s\u1ED1 b\xE1n ch\u01B0a c\xF3)" : e1.message };
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const hasShip = parsed.lines.some((l) => l.shipStatus);
  const hasDelivered = parsed.lines.some((l) => l.deliveredAt);
  for (let i = 0; i < parsed.lines.length; i += 400) {
    const part = parsed.lines.slice(i, i + 400).map((l) => ({
      order_id: l.orderId,
      sku: l.sku,
      seq: l.seq,
      code: l.code,
      ordered_at: l.orderedAt,
      qty: l.qty,
      price: l.price,
      status: l.status,
      source: l.source,
      branch: l.branch,
      tags: l.tags,
      staff: l.staff,
      ...hasDelivered ? { delivered_at: l.deliveredAt } : {},
      ...hasShip ? { ship_status: l.shipStatus, return_status: l.returnStatus, refund_status: l.refundStatus } : {},
      import_id: imp.id,
      updated_at: now4
    }));
    const write = async () => {
      let r = await db.from("imported_order_lines").upsert(part, { onConflict: "order_id,sku,seq" });
      for (let a = 0; a < 3 && r.error && /timeout/i.test(r.error.message); a++) {
        await new Promise((x) => setTimeout(x, 1500 * (a + 1)));
        r = await db.from("imported_order_lines").upsert(part, { onConflict: "order_id,sku,seq" });
      }
      return r;
    };
    let { error } = await write();
    for (const col of ["ship_status", "return_status", "refund_status", "delivered_at", "staff", "tags"]) {
      if (!error || !error.message.includes(col)) continue;
      for (const r of part) delete r[col];
      ({ error } = await write());
    }
    if (error) return { error: `Ghi s\u1ED1 b\xE1n l\u1ED7i: ${error.message}` };
  }
  {
    const craft = /* @__PURE__ */ new Map();
    for (const l of parsed.lines) if (/^MATRUNGGIAN/i.test(l.sku) && !craft.has(l.orderId)) craft.set(l.orderId, { order_id: l.orderId, kind: /VANG/i.test(l.sku) ? "vang" : "bac", ordered_on: l.orderedAt.slice(0, 10), source: "import" });
    const rows = [...craft.values()];
    for (let i = 0; i < rows.length; i += 500) await db.from("craft_orders").upsert(rows.slice(i, i + 500), { onConflict: "order_id", ignoreDuplicates: true });
  }
  const orderIds = [...new Set(parsed.lines.map((l) => l.orderId))];
  let removed = 0, failed = 0, lastErr = "";
  for (let i = 0; i < orderIds.length; i += 150) {
    const batch = orderIds.slice(i, i + 150);
    let done3 = false;
    for (let attempt2 = 0; attempt2 < 3 && !done3; attempt2++) {
      const { data, error } = await db.from("imported_order_lines").delete().in("order_id", batch).lt("updated_at", now4).select("order_id");
      if (!error) {
        removed += data?.length ?? 0;
        done3 = true;
      } else {
        lastErr = error.message;
        if (attempt2 < 2) await new Promise((r) => setTimeout(r, 800 * (attempt2 + 1)));
      }
    }
    if (!done3) failed += batch.length;
  }
  if (failed) return { error: `\u0110\xE3 ghi s\u1ED1 b\xE1n nh\u01B0ng ch\u01B0a d\u1ECDn \u0111\u01B0\u1EE3c d\xF2ng c\u0169 c\u1EE7a ${failed} \u0111\u01A1n (${lastErr}). Nh\u1EADp l\u1EA1i \u0111\xFAng file n\xE0y \u0111\u1EC3 d\u1ECDn ti\u1EBFp \u2014 kh\xF4ng b\u1ECB nh\xE2n \u0111\xF4i.` };
  const chunked = form.get("final") !== null, isFinal = form.get("final") !== "0";
  if (isFinal) {
    invalidateSpuRows();
    invalidateImportWindow();
    await refreshTeamLines().catch(() => null);
  }
  const staff = await saveStaffNames(parsed.lines.map((l) => l.staff)).catch(() => null);
  if (!chunked) revalidatePath("/spu");
  return {
    staffNames: staff?.names,
    staffMatched: staff?.matched,
    staffUnmatched: staff?.unmatched.slice(0, 8),
    staffSaved: staff?.saved,
    ok: true,
    file: file.name,
    imported: parsed.lines.length,
    removedLines: removed,
    orders: parsed.orders,
    codes: parsed.codes,
    qty: parsed.qty,
    otherQty: parsed.otherQty,
    otherCodes: parsed.otherCodes,
    from: parsed.from,
    to: parsed.to,
    gifts: parsed.giftLines,
    refunds: parsed.refundLines,
    skippedInvalid: parsed.skippedInvalid,
    cancelled: parsed.cancelledLines
  };
}
var n02 = (x) => (x ?? 0).toLocaleString("vi-VN");
var sumInv = (r) => `${r.file ?? ""} \xB7 ${n02(r.imported)} d\xF2ng, ${n02(r.spus)} SPU, ${n02(r.skus)} SKU, ${n02(r.warehouses)} kho`;
var detInv = (r) => ({ file: r.file, rows: r.imported, spus: r.spus, skus: r.skus, warehouses: r.warehouses, skipped: r.skipped, stock: r.stock, incoming: r.incoming });
var sumSales = (r) => `${r.file ?? ""} \xB7 ${n02(r.imported)} d\xF2ng, ${n02(r.orders)} \u0111\u01A1n, ${n02(r.qty)} s\u1EA3n ph\u1EA9m${r.from ? `, ${r.from} \u2192 ${r.to}` : ""}`;
var detSales = (r) => ({ file: r.file, rows: r.imported, orders: r.orders, qty: r.qty, from: r.from, to: r.to, removedLines: r.removedLines, cancelled: r.cancelled, refunds: r.refunds });
async function importInventory(prev, form) {
  return viaNest("SPU", "importInventory", [prev, form], () => logged("import_inventory", ["admin", "rnd"], () => importInventoryRaw(prev, form), sumInv, detInv));
}
async function importInventoryParsed(arg) {
  return viaNest("SPU", "importInventoryParsed", [arg], () => logged("import_inventory", ["admin", "rnd"], () => importInventoryParsedRaw(arg), sumInv, detInv));
}
async function importSales(prev, form) {
  return viaNest("SPU", "importSales", [prev, form], () => logged("import_sales", ["admin", "rnd"], () => importSalesRaw(prev, form), sumSales, detSales));
}

// src/app/(dash)/actions.ts
init_next_cache();
init_session_worker();
init_sync();
init_system_log();
init_data();
init_nest();
async function syncNow() {
  return viaNest("DASH", "syncNow", [], () => syncNowLocal());
}
async function syncNowLocal() {
  const user = await requireActionUser(["admin", "rnd"]);
  const results = await syncAll({ days: 3, postDays: 30, minAgeMin: 0, by: actorOf(user) });
  revalidatePath("/", "layout");
  return results;
}
async function loadChannelBreakdown(code, from, to) {
  return viaNest("DASH", "loadChannelBreakdown", [code, from, to], async () => {
    await requireActionUser();
    return getSalesByChannel(code, from, to);
  });
}

// src/app/(dash)/qlhn/push-actions.ts
init_next_cache();
init_session_worker();
init_admin();
init_pipeline();

// src/lib/team-push.ts
init_server_only();
init_next_cache();
init_admin();
init_cache_tags();
init_spu_tracking();
async function loadPushRequests(team) {
  const { data, error } = await sb.sales().rpc("tr_push_requests", { p_team: team });
  if (error) throw error;
  return data ?? [];
}

// src/app/(dash)/qlhn/push-actions.ts
var fail = (error) => ({ ok: false, error });
var missing2 = (e) => e?.code === "PGRST205" || e?.code === "42P01" || /push_requests/.test(e?.message ?? "");
async function createPushRequest(input) {
  const user = await requireActionUser(["admin"]);
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,20}$/.test(code)) return fail("M\xE3 SPU kh\xF4ng h\u1EE3p l\u1EC7");
  const teams = await getTeams(true);
  if (!teams.some((t) => t.name === input.team)) return fail("Ch\u1ECDn team \u0111\u01B0\u1EE3c giao");
  const target = Math.floor(Number(input.target));
  if (!Number.isFinite(target) || target < 1 || target > 200) return fail("S\u1ED1 video m\u1EE5c ti\xEAu t\u1EEB 1 \u0111\u1EBFn 200");
  const priority = ["high", "mid", "low"].includes(input.priority) ? input.priority : "mid";
  if (input.due && !/^\d{4}-\d{2}-\d{2}$/.test(input.due)) return fail("H\u1EA1n ho\xE0n th\xE0nh kh\xF4ng h\u1EE3p l\u1EC7");
  const { error } = await sb.sales().from("push_requests").insert({
    code,
    team: input.team,
    priority,
    target_videos: target,
    due_on: input.due || null,
    note: input.note.trim().slice(0, 500) || null,
    created_by: user.id,
    created_by_name: user.full_name ?? null
  });
  if (error) return fail(missing2(error) ? "Ch\u01B0a ch\u1EA1y migration 085 trong Supabase" : error.message);
  revalidatePath("/qlhn");
  return { ok: true };
}
async function setPushStatus(id, status) {
  const user = await requireActionUser();
  if (!["todo", "doing", "done"].includes(status)) return fail("Tr\u1EA1ng th\xE1i kh\xF4ng h\u1EE3p l\u1EC7");
  const all = await loadPushRequests(null).catch(() => []);
  const r = all.find((x) => x.id === id);
  if (!r) return fail("Kh\xF4ng t\xECm th\u1EA5y y\xEAu c\u1EA7u");
  const myTeam = user.is_team_lead && user.team_id ? (await getTeams(true)).find((t) => t.id === user.team_id)?.name ?? null : null;
  if (user.role !== "admin" && !(myTeam && myTeam === r.team)) return fail("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c tr\u01B0\u1EDFng team \u0111\u01B0\u1EE3c giao m\u1EDBi c\u1EADp nh\u1EADt y\xEAu c\u1EA7u n\xE0y");
  if (status === "done" && r.done_videos < r.target) return fail(`Ch\u01B0a \u0111\u1EE7 video th\u1EF1c t\u1EBF: team m\u1EDBi \u0111\u0103ng ${r.done_videos}/${r.target} video cho ${r.code} t\u1EEB ng\xE0y giao vi\u1EC7c`);
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const patch = status === "doing" ? { status, started_at: r.started ?? now4, done_at: null } : status === "done" ? { status, started_at: r.started ?? now4, done_at: now4 } : { status, started_at: null, done_at: null };
  const { error } = await sb.sales().from("push_requests").update(patch).eq("id", id);
  if (error) return fail(error.message);
  revalidatePath("/qlhn");
  return { ok: true };
}
async function deletePushRequest(id) {
  await requireActionUser(["admin"]);
  const { error } = await sb.sales().from("push_requests").delete().eq("id", id);
  if (error) return fail(error.message);
  revalidatePath("/qlhn");
  return { ok: true };
}

// src/app/(dash)/sample-push/actions.ts
init_next_cache();
init_cache_tags();
init_session_worker();
init_admin();

// src/lib/handoff.ts
init_server_only();
init_admin();
init_session_worker();
var canAssignHandoff = (u, productTeamId) => u.role === "admin" || u.role === "rnd" && (!productTeamId || inTeam(u, productTeamId));
var canWorkHandoff = (u, teamId) => u.role === "rnd" && inTeam(u, teamId);

// src/app/(dash)/sample-push/actions.ts
init_pipeline_constants();
init_nest();
var NEXT = {
  pending: ["received", "returned"],
  received: ["developing", "done", "returned"],
  developing: ["done", "returned"],
  done: [],
  returned: []
};
var MULTI_HINT = "Ch\u01B0a ch\u1EA1y migration 034 trong Supabase (cho ph\xE9p giao 1 m\u1EABu cho nhi\u1EC1u team). Hi\u1EC7n ch\u1EC9 giao \u0111\u01B0\u1EE3c cho 1 team m\u1ED7i l\u1EA7n";
var MIGRATION_HINT = "Ch\u01B0a ch\u1EA1y migration 033 trong Supabase (th\xEAm c\u1ED9t team_id / deadline cho phi\u1EBFu giao vi\u1EC7c)";
var missingCol = (e) => e.code === "42703" || e.code === "PGRST204" || /team_id|deadline/.test(e.message ?? "");
var refresh = (productId) => {
  bust(TAG.handoffs);
  revalidatePath("/sample-push");
  revalidatePath("/sample-push/overview");
  if (productId) revalidatePath(`/rnd/${productId}`);
};
var cleanDate = (v) => v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
async function moveHandoffImpl(id, to, note) {
  const user = await requireActionUser(["rnd", "admin"]);
  const db = sb.rnd();
  const { data: h } = await db.from("handoffs").select("*").eq("id", id).single();
  if (!h) throw new Error("Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu giao vi\u1EC7c");
  if (!canWorkHandoff(user, h.team_id ?? null)) throw new Error(h.team_id ? "Ch\u1EC9 th\xE0nh vi\xEAn team \u0111\u01B0\u1EE3c giao m\u1EDBi thao t\xE1c phi\u1EBFu n\xE0y (Qu\u1EA3n l\xFD kh\xF4ng thao t\xE1c thay team)" : "Phi\u1EBFu ch\u01B0a \u0111\u01B0\u1EE3c ph\xE2n c\xF4ng cho team n\xE0o");
  if (!NEXT[h.status].includes(to)) throw new Error("Kh\xF4ng chuy\u1EC3n \u0111\u01B0\u1EE3c sang tr\u1EA1ng th\xE1i n\xE0y");
  if (to === "returned" && !note?.trim()) throw new Error("Ghi l\xFD do t\u1EEB ch\u1ED1i");
  const now4 = (/* @__PURE__ */ new Date()).toISOString();
  const patch = { status: to, updated_at: now4 };
  if (to === "received") {
    patch.received_at = now4;
    patch.assignee_id = h.assignee_id ?? user.id;
  }
  if (to === "done") patch.done_at = now4;
  if (note?.trim()) patch.saobien_note = note.trim();
  const { error } = await db.from("handoffs").update(patch).eq("id", id).eq("status", h.status);
  if (error) throw new Error(error.message);
  await db.from("handoff_events").insert({ handoff_id: id, actor_id: user.id, action: to, note: note?.trim() || null });
  refresh(h.product_id);
}
async function cancelHandoffImpl(id) {
  const user = await requireActionUser(["rnd", "admin"]);
  const db = sb.rnd();
  const { data: h } = await db.from("handoffs").select("status, product_id").eq("id", id).single();
  if (!h) throw new Error("Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu giao vi\u1EC7c");
  if (h.status !== "pending") throw new Error("Team Sao Bi\u1EC3n \u0111\xE3 ti\u1EBFp nh\u1EADn \u2014 kh\xF4ng hu\u1EF7 \u0111\u01B0\u1EE3c, h\xE3y trao \u0111\u1ED5i v\u1EDBi team \u0111\xF3");
  await db.from("handoff_events").insert({ handoff_id: id, actor_id: user.id, action: "cancelled" });
  await db.from("handoffs").update({ status: "returned", saobien_note: "R&D hu\u1EF7 giao vi\u1EC7c", updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", id);
  refresh(h.product_id);
}
async function validTeams(teamIds, ownTeam) {
  const ids = [...new Set(teamIds.filter(Boolean))].filter((t) => t !== ownTeam);
  if (!ids.length) throw new Error("Ch\u1ECDn \xEDt nh\u1EA5t 1 team nh\u1EADn vi\u1EC7c (kh\xE1c team y\xEAu c\u1EA7u)");
  const { data } = await sb.core().from("teams").select("id, name").in("id", ids).eq("is_active", true);
  if (!data?.length) throw new Error("Ch\u1ECDn team nh\u1EADn vi\u1EC7c");
  return data;
}
async function assignHandoffImpl(id, teamIds, deadline, note) {
  const user = await requireActionUser(["rnd", "admin"]);
  const db = sb.rnd();
  const { data: h } = await db.from("handoffs").select("*, product:products(team_id)").eq("id", id).single();
  if (!h) throw new Error("Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu giao vi\u1EC7c");
  const productTeam = h.product?.team_id ?? null;
  if (!canAssignHandoff(user, productTeam)) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c team y\xEAu c\u1EA7u \u0111\u01B0\u1EE3c ph\xE2n c\xF4ng");
  if (h.status === "received" || h.status === "developing" || h.status === "done") throw new Error("Team \u0111\u01B0\u1EE3c giao \u0111\xE3 ti\u1EBFp nh\u1EADn \u2014 kh\xF4ng \u0111\u1ED5i team \u0111\u01B0\u1EE3c");
  const teams = await validTeams(teamIds, productTeam);
  const { data: openRows } = await db.from("handoffs").select("team_id").eq("product_id", h.product_id).neq("status", "returned").neq("id", id);
  const taken = new Set((openRows ?? []).map((r) => r.team_id));
  const todo = teams.filter((t) => !taken.has(t.id));
  if (!todo.length) throw new Error("C\xE1c team \u0111\xE3 ch\u1ECDn \u0111\u1EC1u \u0111ang c\xF3 phi\u1EBFu giao vi\u1EC7c cho m\u1EABu n\xE0y");
  const now4 = (/* @__PURE__ */ new Date()).toISOString(), dl = cleanDate(deadline), nt = note.trim();
  const [first, ...others] = todo;
  const created = [];
  for (const t of others) {
    const { data: c, error: e2 } = await db.from("handoffs").insert({
      product_id: h.product_id,
      decision_id: h.decision_id ?? null,
      result: h.result ?? null,
      snapshot: h.snapshot ?? {},
      source_url: h.source_url ?? null,
      rnd_note: nt || h.rnd_note || null,
      status: "pending",
      team_id: t.id,
      deadline: dl,
      created_by: user.id
    }).select("id").single();
    if (e2) {
      if (created.length) await db.from("handoffs").delete().in("id", created);
      throw new Error(e2.code === "23505" ? MULTI_HINT : e2.message);
    }
    created.push(c.id);
    await db.from("handoff_events").insert({ handoff_id: c.id, actor_id: user.id, action: "assigned", note: `${t.name}${nt ? ` \u2014 ${nt}` : ""}` });
  }
  const { error } = await db.from("handoffs").update({
    team_id: first.id,
    deadline: dl,
    status: "pending",
    assignee_id: null,
    received_at: null,
    updated_at: now4,
    ...nt ? { rnd_note: nt } : {}
  }).eq("id", id);
  if (error) {
    if (created.length) await db.from("handoffs").delete().in("id", created);
    throw new Error(missingCol(error) ? MIGRATION_HINT : error.message);
  }
  await db.from("handoff_events").insert({ handoff_id: id, actor_id: user.id, action: "assigned", note: `${first.name}${nt ? ` \u2014 ${nt}` : ""}` });
  refresh(h.product_id);
}
async function createVideoRequestImpl(productId, teamIds, deadline, note) {
  const user = await requireActionUser(["rnd", "admin"]);
  const db = sb.rnd();
  const { data: p } = await db.from("products").select("id, code, stage, team_id, source_url, killed_at").eq("id", productId).single();
  if (!p) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu");
  if (!canAssignHandoff(user, p.team_id ?? null)) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c team s\u1EDF h\u1EEFu m\u1EABu \u0111\u01B0\u1EE3c giao vi\u1EC7c");
  if (!p.stage || stageIndex(p.stage) < stageIndex("p3")) throw new Error("Ch\u1EC9 giao l\xEAn video t\u1EEB P3 (Ho\xE0n th\xE0nh m\u1EABu) tr\u1EDF \u0111i");
  if (p.killed_at) throw new Error("M\u1EABu \u0111\xE3 d\u1EEBng");
  const teams = await validTeams(teamIds, p.team_id ?? null);
  const { data: openRows } = await db.from("handoffs").select("team_id").eq("product_id", productId).neq("status", "returned");
  const taken = new Set((openRows ?? []).map((r) => r.team_id));
  const todo = teams.filter((t) => !taken.has(t.id));
  if (!todo.length) throw new Error("C\xE1c team \u0111\xE3 ch\u1ECDn \u0111\u1EC1u \u0111ang c\xF3 phi\u1EBFu giao vi\u1EC7c cho m\u1EABu n\xE0y");
  const nt = note.trim(), dl = cleanDate(deadline);
  for (const t of todo) {
    const { data: h, error } = await db.from("handoffs").insert({
      product_id: productId,
      result: null,
      snapshot: {},
      source_url: p.source_url ?? null,
      rnd_note: nt || null,
      status: "pending",
      team_id: t.id,
      deadline: dl,
      created_by: user.id
    }).select("id").single();
    if (error) throw new Error(error.code === "23505" ? MULTI_HINT : missingCol(error) || /null value in column/.test(error.message) ? MIGRATION_HINT : error.message);
    await db.from("handoff_events").insert({ handoff_id: h.id, actor_id: user.id, action: "created", note: `giao cho ${t.name}${nt ? ` \u2014 ${nt}` : ""}` });
  }
  refresh(productId);
}
async function moveHandoff(id, to, note) {
  return viaNest("SAMPLE_PUSH", "moveHandoff", [id, to, note], () => attempt(() => moveHandoffImpl(id, to, note)));
}
async function cancelHandoff(id) {
  return viaNest("SAMPLE_PUSH", "cancelHandoff", [id], () => attempt(() => cancelHandoffImpl(id)));
}
async function assignHandoff(id, teamIds, deadline, note) {
  return viaNest("SAMPLE_PUSH", "assignHandoff", [id, teamIds, deadline, note], () => attempt(() => assignHandoffImpl(id, teamIds, deadline, note)));
}
async function createVideoRequest(productId, teamIds, deadline, note) {
  return viaNest("SAMPLE_PUSH", "createVideoRequest", [productId, teamIds, deadline, note], () => attempt(() => createVideoRequestImpl(productId, teamIds, deadline, note)));
}

// src/app/(dash)/rnd-library/actions.ts
init_next_cache();
init_session_worker();
init_admin();
init_nest();
async function searchProducts(q) {
  return viaNest("RND_LIBRARY", "searchProducts", [q], () => searchProductsLocal(q));
}
async function searchProductsLocal(q) {
  await requireActionUser(["admin", "rnd"]);
  const s = q.trim().replace(/[%,()]/g, " ").slice(0, 60);
  if (s.length < 2) return [];
  const { data } = await sb.rnd().from("products").select("id, st_code, code, name").or(`st_code.ilike.%${s}%,code.ilike.%${s}%,name.ilike.%${s}%`).order("created_at", { ascending: false }).limit(8);
  return (data ?? []).map((p) => ({ id: p.id, label: p.code || p.st_code || "\u2014", name: p.name ?? "" }));
}
async function searchSpus(q) {
  return viaNest("RND_LIBRARY", "searchSpus", [q], () => searchSpusLocal(q));
}
async function searchSpusLocal(q) {
  await requireActionUser(["admin", "rnd"]);
  const s = q.trim().replace(/[%,()*]/g, " ").slice(0, 60);
  if (s.length < 2) return [];
  const { data: meta } = await sb.sales().from("spu_summary_meta").select("run_id").limit(1).maybeSingle();
  if (!meta?.run_id) return [];
  const { data } = await sb.sales().from("spu_summary").select("code, name").eq("run_id", meta.run_id).or(`code.ilike.${s}%,name.ilike.%${s}%`).order("code").limit(8);
  return (data ?? []).map((r) => ({ code: String(r.code), name: String(r.name ?? "") }));
}
async function attachPostCode(postId, rawCode) {
  return viaNest("RND_LIBRARY", "attachPostCode", [postId, rawCode], () => attachPostCodeLocal(postId, rawCode));
}
async function attachPostCodeLocal(postId, rawCode) {
  const user = await requireActionUser(["admin", "rnd"]);
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z]{1,4}\d{3,}$/.test(code)) throw new Error("M\xE3 SPU kh\xF4ng h\u1EE3p l\u1EC7 (VD D0002, N0123)");
  const { error } = await sb.social().from("post_codes").upsert({ post_id: postId, code, linked_by: user.id });
  if (error) throw new Error(error.code === "PGRST205" || error.code === "42P01" ? "Ch\u01B0a ch\u1EA1y migration 081 trong Supabase" : error.message);
  const { data: post } = await sb.social().from("posts").select("product_codes, unknown_codes").eq("id", postId).maybeSingle();
  if (!post) throw new Error("Kh\xF4ng t\xECm th\u1EA5y video");
  const cur = post.product_codes ?? [];
  const oldUnk = post.unknown_codes ?? [];
  const unk = oldUnk.filter((u) => u !== code);
  if (!cur.includes(code) || unk.length !== oldUnk.length) {
    await sb.social().from("posts").update({ product_codes: cur.includes(code) ? cur : [...cur, code], unknown_codes: unk }).eq("id", postId);
  }
  revalidatePath("/rnd-library");
}
async function detachPostCode(postId, rawCode) {
  return viaNest("RND_LIBRARY", "detachPostCode", [postId, rawCode], () => detachPostCodeLocal(postId, rawCode));
}
async function detachPostCodeLocal(postId, rawCode) {
  await requireActionUser(["admin", "rnd"]);
  const code = rawCode.trim().toUpperCase();
  const { error } = await sb.social().from("post_codes").delete().eq("post_id", postId).eq("code", code);
  if (error) throw new Error(error.message);
  const { data: post } = await sb.social().from("posts").select("product_codes, hashtags").eq("id", postId).maybeSingle();
  const fromTag = (post?.hashtags ?? []).some((h) => h.toUpperCase() === code);
  if (post && !fromTag) await sb.social().from("posts").update({ product_codes: (post.product_codes ?? []).filter((c) => c !== code) }).eq("id", postId);
  revalidatePath("/rnd-library");
}
async function linkPostProduct(postId, productId) {
  return viaNest("RND_LIBRARY", "linkPostProduct", [postId, productId], () => linkPostProductLocal(postId, productId));
}
async function linkPostProductLocal(postId, productId) {
  const user = await requireActionUser(["admin", "rnd"]);
  const { data: p } = await sb.rnd().from("products").select("id, code").eq("id", productId).maybeSingle();
  if (!p) throw new Error("Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m");
  const { error } = await sb.social().from("post_links").upsert({ post_id: postId, product_id: productId, linked_by: user.id });
  if (error) throw new Error(error.code === "PGRST205" || error.code === "42P01" ? "Ch\u01B0a ch\u1EA1y migration 023 trong Supabase" : error.message);
  if (p.code) {
    const code = String(p.code).toUpperCase();
    const { data: post } = await sb.social().from("posts").select("product_codes").eq("id", postId).maybeSingle();
    const cur = post?.product_codes ?? [];
    if (!cur.includes(code)) await sb.social().from("posts").update({ product_codes: [...cur, code] }).eq("id", postId);
  }
  revalidatePath("/rnd-library");
}
async function unlinkPostProduct(postId, productId) {
  return viaNest("RND_LIBRARY", "unlinkPostProduct", [postId, productId], () => unlinkPostProductLocal(postId, productId));
}
async function unlinkPostProductLocal(postId, productId) {
  await requireActionUser(["admin", "rnd"]);
  const { error } = await sb.social().from("post_links").delete().eq("post_id", postId).eq("product_id", productId);
  if (error) throw new Error(error.message);
  revalidatePath("/rnd-library");
}

// src/app/(dash)/rnd/settings/actions.ts
init_session_worker();
init_admin();
init_pipeline();
init_rnd_options();

// src/lib/rnd-flow.ts
init_server_only();
init_rnd_ping();
init_next_cache();
init_admin();
init_session_worker();
init_pipeline_constants();
init_rnd_options();
init_pipeline();
init_vn_date();
var now = () => (/* @__PURE__ */ new Date()).toISOString();
var today = () => VN_DAY_FMT.format(/* @__PURE__ */ new Date());
async function logEvent(productId, actorId, action, changes = null) {
  await sb.rnd().from("product_events").insert({ product_id: productId, actor_id: actorId, action, changes });
}
async function logStatus(entity, entityId, value, actorId) {
  await sb.rnd().from("status_log").insert({ entity, entity_id: String(entityId), value, actor_id: actorId });
}
function revalidateRnd(productId) {
  pingRnd();
  for (const p of ["/rnd", "/rnd/design-3d", "/rnd/orders", "/rnd/media", "/rnd/traffic", "/rnd/win", "/rnd/commercial", "/tasks"]) revalidatePath(p);
  if (productId) revalidatePath(`/rnd/${productId}`);
}
async function reachStage(productId, to, actorId, note) {
  const { data: p } = await sb.rnd().from("products").select("stage").eq("id", productId).single();
  if (!p?.stage || stageIndex(to) <= stageIndex(p.stage)) return false;
  const { error } = await sb.rnd().from("products").update({ stage: to, stage_at: now() }).eq("id", productId);
  if (error) {
    console.error("reachStage:", error.message);
    return false;
  }
  await logEvent(productId, actorId, "stage_changed", { stage: [p.stage, to], ...note ? { note: [null, note] } : {} });
  return true;
}
async function afterApproved(productId, actorId) {
  await reachStage(productId, "p1", actorId);
  const { data: t } = await sb.rnd().from("design_tasks").select("product_id").eq("product_id", productId).maybeSingle();
  if (!t) await sb.rnd().from("design_tasks").insert({ product_id: productId, status: "todo", created_by: null });
}
async function afterDesignPassed(productId, actorId) {
  const { count } = await sb.rnd().from("sample_orders").select("*", { count: "exact", head: true }).eq("product_id", productId);
  if (!count) {
    const opts = await getRndOptions();
    const first = draftStatuses(opts.order_status)[0];
    const { data: o2 } = await sb.rnd().from("sample_orders").insert({ product_id: productId, status: first, qty: 1, created_by: actorId }).select("id").single();
    if (o2) await logStatus("order", o2.id, first, actorId);
  }
}
async function afterOrderStatus(orderId, status, actorId) {
  const opts = await getRndOptions();
  const { data: o2 } = await sb.rnd().from("sample_orders").select("product_id, received_at").eq("id", orderId).single();
  if (!o2) return;
  await logStatus("order", orderId, status, actorId);
  if (flagged(opts.order_status, "done").includes(status)) {
    if (!o2.received_at) await sb.rnd().from("sample_orders").update({ received_at: today() }).eq("id", orderId);
    await reachStage(o2.product_id, "p3", actorId);
    const { data: existing } = await sb.rnd().from("media_requests").select("request_type").eq("product_id", o2.product_id);
    if (!(existing ?? []).some((r) => !isCraftOnly(r.request_type))) await sb.rnd().from("media_requests").insert({ product_id: o2.product_id, request_type: HAND_VIDEO_TYPE, created_by: null });
  }
}
async function afterMediaChange(productId, actorId) {
  const { data: reqs } = await sb.rnd().from("media_requests").select("approval, status, drive_url, request_type").eq("product_id", productId);
  const hand0 = (reqs ?? []).filter((r) => !isCraftOnly(r.request_type));
  const hand = hand0.length ? hand0 : reqs ?? [];
  if (!hand.length || hand.some((r) => r.approval !== "pass" && r.status !== "done")) return;
  const { data: p } = await sb.rnd().from("products").select("source_url").eq("id", productId).single();
  const drive = hand.find((r) => r.drive_url)?.drive_url;
  if (drive && !p?.source_url) await sb.rnd().from("products").update({ source_url: drive }).eq("id", productId);
  await reachStage(productId, "p4", actorId);
}
async function requestCraftVideo(productId, actorId) {
  const { count } = await sb.rnd().from("media_requests").select("*", { count: "exact", head: true }).eq("product_id", productId).eq("request_type", CRAFT_VIDEO_TYPE);
  if (count) return false;
  await sb.rnd().from("media_requests").insert({ product_id: productId, request_type: CRAFT_VIDEO_TYPE, created_by: actorId });
  await logEvent(productId, actorId, "craft_video_requested");
  return true;
}
async function decideResult(productId, user, input) {
  const { result, note } = input;
  const [{ data: product3 }, { data: prev }] = await Promise.all([
    sb.rnd().from("products").select("*").eq("id", productId).single(),
    sb.rnd().from("current_decisions").select("result").eq("product_id", productId).maybeSingle()
  ]);
  if (!product3) return "Kh\xF4ng t\xECm th\u1EA5y m\u1EABu";
  if (!canApprove(user, product3.team_id ?? null)) return "Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c tr\u01B0\u1EDFng team c\u1EE7a m\u1EABu \u0111\u01B0\u1EE3c duy\u1EC7t k\u1EBFt qu\u1EA3";
  if (input.winQty !== void 0 && input.winQty !== null && !(input.winQty > 0)) return "SL duy\u1EC7t s\u1EA3n xu\u1EA5t ph\u1EA3i l\u1EDBn h\u01A1n 0";
  const { data: ev } = product3.code ? await sb.rnd().from("evaluations").select("*").eq("code", product3.code).maybeSingle() : { data: null };
  const suggested = ev?.result ?? null;
  if (suggested && suggested !== "testing" && suggested !== result && !note) {
    return `H\u1EC7 th\u1ED1ng \u0111\u1EC1 xu\u1EA5t ${suggested.toUpperCase().replace("_", " ")} \u2014 ghi l\xFD do khi ch\u1ECDn kh\xE1c`;
  }
  const stageNow = product3.stage;
  const commercialEval = stageNow && stageIndex(stageNow) >= stageIndex("p4") ? await evaluateCommercial(productId).catch(() => null) : null;
  if (commercialEval && !note) {
    const s = commercialEval.result.suggestion;
    if (s === "reject" && result !== "fail") return "\u0110\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1: ch\u01B0a n\xEAn duy\u1EC7t \u2014 ghi l\xFD do khi v\u1EABn duy\u1EC7t";
    if (s === "approve" && result === "fail") return "\u0110\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1: n\xEAn duy\u1EC7t \u2014 ghi l\xFD do khi kh\xF4ng duy\u1EC7t";
  }
  if (input.handoff) {
    if (result === "fail") return "M\u1EABu FAIL kh\xF4ng \u0111\u1EA9y m\u1EABu \u0110VKD";
    if (!product3.source_url) return "Thi\u1EBFu link kho Source tr\u01B0\u1EDBc khi t\u1EA1o phi\u1EBFu \u0111\u1EA9y m\u1EABu \u0110VKD";
  }
  const snapshot = ev ? {
    suggested,
    source: ev.source,
    window: [ev.first_post_date, ev.window_end],
    days_elapsed: ev.days_elapsed,
    age: ev.age,
    metrics: ev.metrics,
    checks: ev.checks,
    sales_status: ev.sales_status,
    traffic_status: ev.traffic_status
  } : { suggested: null };
  const at = now();
  const { data: decision, error } = await sb.rnd().from("decisions").insert({
    product_id: productId,
    session_id: ev?.session_id ?? null,
    result,
    suggested,
    note,
    snapshot,
    decided_by: user.id
  }).select("id").single();
  if (error) return error.message;
  const target = input.toCommercial || product3.stage && stageIndex(product3.stage) >= stageIndex("p5") ? "p6" : "p5";
  const pipeline = product3.stage ? result === "fail" ? { killed_at: at, kill_reason: `FAIL sau test${note ? `: ${note}` : ""}` } : {
    stage: target,
    stage_at: at,
    killed_at: null,
    kill_reason: null,
    ...input.winQty !== void 0 ? { win_qty: input.winQty } : {},
    ...product3.launch_date ? {} : { launch_date: today() }
  } : {};
  const { error: pErr } = await sb.rnd().from("products").update({ status: "ended", updated_by: user.id, ...pipeline }).eq("id", productId);
  if (pErr) return `\u0110\xE3 l\u01B0u k\u1EBFt lu\u1EADn nh\u01B0ng ch\u01B0a c\u1EADp nh\u1EADt \u0111\u01B0\u1EE3c m\u1EABu: ${pErr.message}`;
  if (product3.stage && result !== "fail" && product3.killed_at) await logEvent(productId, user.id, "restored", { kill_reason: [product3.kill_reason, null] });
  if (product3.stage && result !== "fail" && product3.stage !== target) await logEvent(productId, user.id, "stage_changed", { stage: [product3.stage, target] });
  if (commercialEval) {
    const { error: crErr } = await sb.rnd().from("commercial_reviews").insert({
      product_id: productId,
      decided_by: user.id,
      decision: result === "fail" ? "reject" : "approve",
      suggestion: commercialEval.result.suggestion,
      approved_qty: input.winQty ?? null,
      note: note ?? null,
      snapshot: { input: commercialEval.input, result: commercialEval.result, rules: commercialEval.rules, salesCodes: commercialEval.salesCodes }
    });
    if (crErr && crErr.code !== "42P01" && crErr.code !== "PGRST205") console.error("commercial_reviews:", crErr.message);
  }
  if (ev?.session_id) await sb.rnd().from("test_sessions").update({ status: "ended", ended_at: at }).eq("id", ev.session_id).eq("status", "running");
  await logEvent(productId, user.id, "result_confirmed", { result: [prev?.result ?? null, result] });
  if (input.handoff) {
    const { data: h, error: hErr } = await sb.rnd().from("handoffs").insert({
      product_id: productId,
      decision_id: decision.id,
      result,
      snapshot,
      source_url: product3.source_url,
      rnd_note: input.handoffNote ?? null,
      created_by: user.id
    }).select("id").single();
    if (hErr) return hErr.code === "23505" ? "M\u1EABu n\xE0y \u0111\xE3 c\xF3 phi\u1EBFu \u0111\u1EA9y m\u1EABu \u0110VKD \u0111ang x\u1EED l\xFD" : hErr.message;
    await sb.rnd().from("handoff_events").insert({ handoff_id: h.id, actor_id: user.id, action: "created", note: input.handoffNote ?? null });
    await logEvent(productId, user.id, "handoff_created");
    revalidatePath("/sample-push");
  }
  revalidateRnd(productId);
  revalidatePath("/");
  return null;
}

// src/app/(dash)/rnd/settings/actions.ts
init_cache_tags();
init_nest();
var CASCADE = {
  order_status: { table: "sample_orders", cols: ["status"] },
  supplier: { table: "sample_orders", cols: ["supplier"] },
  unit: { table: "sample_orders", cols: ["unit"] },
  media_type: { table: "media_requests", cols: ["request_type"] },
  kill_reason: { table: "products", cols: ["kill_reason"] },
  source_status: { table: "products", cols: ["source_status"] },
  material: { table: "products", cols: ["material"] },
  ref_platform: { table: "products", cols: ["ref_platform"] },
  review: { table: "products", cols: ["traffic_review", "lifecycle_review"] }
};
async function saveOptionListImpl(key2, list, renames) {
  await requireActionUser(["admin", "rnd"]);
  if (!(key2 in OPTION_KEYS)) throw new Error("Danh s\xE1ch kh\xF4ng h\u1EE3p l\u1EC7");
  const clean = list.map((o2) => ({ value: o2.value.trim(), color: o2.color, ...o2.flag ? { flag: o2.flag } : {} })).filter((o2) => o2.value);
  if (!clean.length) throw new Error("Danh s\xE1ch ph\u1EA3i c\xF3 \xEDt nh\u1EA5t 1 l\u1EF1a ch\u1ECDn");
  if (new Set(clean.map((o2) => o2.value)).size !== clean.length) throw new Error("C\xF3 l\u1EF1a ch\u1ECDn b\u1ECB tr\xF9ng t\xEAn");
  if (key2 === "order_status" && !clean.some((o2) => o2.flag === "done")) throw new Error("C\u1EA7n 1 tr\u1EA1ng th\xE1i \u0111\xE1nh d\u1EA5u \u201CHo\xE0n th\xE0nh SX\u201D");
  const current = await getRndOptions();
  const { error } = await sb.core().from("settings").upsert({ key: "rnd_options", value: { ...current, [key2]: clean } });
  if (error) throw new Error(error.message);
  bust(TAG.rndOptions);
  const c = CASCADE[key2];
  if (c) for (const [from, to] of renames) {
    if (!from || !to || from === to) continue;
    for (const col of c.cols) await sb.rnd().from(c.table).update({ [col]: to }).eq(col, from);
  }
  revalidateRnd();
}
async function saveOptionList(key2, list, renames) {
  return viaNest("RND_SETTINGS", "saveOptionList", [key2, list, renames], () => attempt(() => saveOptionListImpl(key2, list, renames)));
}

// src/app/(dash)/rnd/test-codes/actions.ts
init_next_cache();
init_session_worker();
init_engine();
init_sync();
init_code_links();

// src/lib/test-codes.ts
init_server_only();
init_admin();
init_session_worker();
init_tags();
init_code_links();

// src/lib/test-codes-shared.ts
init_tags();
var TEST_CATEGORIES = Object.entries(TEST_CATEGORY_NAMES).map(([key2, name]) => ({ key: key2, label: name.replace(/ test$/i, "") }));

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
async function firstUnusedOnPosts(cat, from) {
  for (let start = from; start < from + 300; start += 25) {
    const cands = Array.from({ length: 25 }, (_, i) => codeOf(cat, start + i));
    const [a, b] = await Promise.all([
      sb.social().from("posts").select("product_codes").overlaps("product_codes", cands).limit(200),
      sb.social().from("posts").select("unknown_codes").overlaps("unknown_codes", cands).limit(200)
    ]);
    const used = new Set([...(a.data ?? []).flatMap((r) => r.product_codes), ...(b.data ?? []).flatMap((r) => r.unknown_codes)].map((c) => c.toUpperCase()));
    const free = cands.findIndex((c) => !used.has(c));
    if (free >= 0) return start + free;
  }
  throw new Error("Kh\xF4ng t\xECm \u0111\u01B0\u1EE3c s\u1ED1 c\xF2n tr\u1ED1ng");
}
async function createTestCode(user, cat, note) {
  if (!(cat in TEST_CATEGORY_NAMES)) throw new Error("Ch\u1ECDn lo\u1EA1i h\xE0ng");
  const text2 = note.trim().slice(0, 120);
  let last = "";
  for (let attempt2 = 0; attempt2 < 8; attempt2++) {
    const max = await maxNumbers();
    const n = await firstUnusedOnPosts(cat, (max[cat] ?? 0) + 1 + attempt2);
    const code = codeOf(cat, n);
    const base = testCodeProductName(code) ?? code;
    const { data, error } = await sb.rnd().from("products").insert({
      code,
      name: text2 ? `${base} \u2014 ${text2}` : base,
      description: text2 || null,
      status: "testing",
      origin: "auto",
      created_by: user.id,
      team_id: user.team_id
      // origin chỉ nhận manual / auto; mã test nhận ra qua dạng mã (isTestCode)
    }).select("id").single();
    if (!error) {
      await sb.rnd().from("product_events").insert({ product_id: data.id, actor_id: user.id, action: "created", changes: { code: [null, code] } });
      return { code, id: data.id };
    }
    if (error.code !== "23505") throw new Error(error.message);
    last = `${code}: ${error.message}`;
  }
  throw new Error(`Nhi\u1EC1u ng\u01B0\u1EDDi \u0111ang t\u1EA1o m\xE3 c\xF9ng l\xFAc \u2014 b\u1EA5m t\u1EA1o l\u1EA1i (${last})`);
}

// src/app/(dash)/rnd/test-codes/actions.ts
init_nest();
async function createTestCodeAction(cat, note) {
  return viaNest("TEST_CODES", "createTestCodeAction", [cat, note], () => attempt(async () => {
    const user = await requireActionUser(["admin", "rnd", "media"]);
    const r = await createTestCode(user, cat, note);
    revalidatePath("/rnd/test-codes");
    return r;
  }));
}
async function refresh2(productId) {
  try {
    await retagPosts();
    await evaluateAll();
  } catch (e) {
    console.error("linkSpu refresh:", e);
  }
  revalidatePath("/rnd/test-codes");
  revalidatePath(`/rnd/${productId}`);
  revalidatePath("/rnd/dashboard");
}
async function linkSpuAction(productId, sku, launchDate, note) {
  return viaNest("TEST_CODES", "linkSpuAction", [productId, sku, launchDate, note], () => attempt(async () => {
    const user = await requireActionUser(["admin", "rnd", "media"]);
    const r = await linkSpu(user, productId, sku, launchDate, note);
    await refresh2(productId);
    return r;
  }));
}
async function unlinkSpuAction(productId, linkId) {
  return viaNest("TEST_CODES", "unlinkSpuAction", [productId, linkId], () => attempt(async () => {
    const user = await requireActionUser(["admin", "rnd", "media"]);
    await unlinkSpu(user, linkId);
    await refresh2(productId);
  }));
}

// src/app/(dash)/rnd/chat-actions.ts
init_session_worker();
init_admin();
init_media();

// src/lib/product-chat.ts
init_server_only();
init_rnd();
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

// src/app/(dash)/rnd/chat-actions.ts
var UUID = /^[0-9a-f-]{36}$/;
var MAX_LEN = 2e3;
var MAX_IMAGES = 8;
var checkId = (id) => {
  if (!UUID.test(id)) throw new Error("M\u1EABu kh\xF4ng h\u1EE3p l\u1EC7");
};
async function fetchProductMessages(productId) {
  return attempt(async () => {
    await requireActionUser();
    checkId(productId);
    return loadProductMessages(productId);
  });
}
async function fetchOlderProductMessages(productId, before) {
  return attempt(async () => {
    await requireActionUser();
    checkId(productId);
    return loadProductMessages(productId, before);
  });
}
async function createChatImageUpload(productId, fileName) {
  return attempt(async () => {
    await requireActionUser();
    checkId(productId);
    return createUploadTicket(newImagePath(`chat/${productId}/`, fileName));
  });
}
async function sendProductMessage(productId, text2, imagePaths = []) {
  return attempt(async () => {
    const user = await requireActionUser();
    checkId(productId);
    const content = text2.trim();
    if (content.length > MAX_LEN) throw new Error(`Tin nh\u1EAFn t\u1ED1i \u0111a ${MAX_LEN} k\xFD t\u1EF1`);
    const images = [...new Set(imagePaths)].filter((p) => p.startsWith(`chat/${productId}/`) && !p.includes(".."));
    if (images.length > MAX_IMAGES) throw new Error(`T\u1ED1i \u0111a ${MAX_IMAGES} \u1EA3nh m\u1ED7i tin`);
    if (!content && !images.length) throw new Error("Ch\u01B0a nh\u1EADp n\u1ED9i dung");
    const { data, error } = await sb.rnd().from("product_messages").insert({ product_id: productId, user_id: user.id, content, image_paths: images }).select(CHAT_COLUMNS).single();
    if (error) {
      if (/product_messages|image_paths/.test(error.message) && /relation|schema cache|does not exist|column/i.test(error.message)) throw new Error("Ch\u01B0a ch\u1EA1y migration 048 (b\u1EA3ng chat) trong Supabase");
      throw error;
    }
    return (await toMessages([data]))[0];
  });
}
async function recallProductMessage(messageId) {
  return attempt(async () => {
    const user = await requireActionUser();
    checkId(messageId);
    const { data: m, error: e1 } = await sb.rnd().from("product_messages").select("user_id, image_paths").eq("id", messageId).maybeSingle();
    if (e1) throw e1;
    if (!m) throw new Error("Kh\xF4ng t\xECm th\u1EA5y tin nh\u1EAFn");
    if (m.user_id !== user.id && user.role !== "admin") throw new Error("Ch\u1EC9 ng\u01B0\u1EDDi g\u1EEDi ho\u1EB7c Qu\u1EA3n l\xFD \u0111\u01B0\u1EE3c thu h\u1ED3i tin nh\u1EAFn");
    const { error } = await sb.rnd().from("product_messages").update({ recalled_at: (/* @__PURE__ */ new Date()).toISOString(), image_paths: [] }).eq("id", messageId);
    if (error) throw error;
    const paths = m.image_paths ?? [];
    if (paths.length) await removeFiles(paths).catch((e) => console.error("recall removeFiles:", e));
    return true;
  });
}

// src/app/(dash)/rnd/score-actions.ts
init_session_worker();
init_admin();
init_pipeline_constants();
init_rnd();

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
  if (total < cfg2.pass) reasons.push(`T\u1ED5ng ${fmt2(total)} < ${cfg2.pass} \u0111i\u1EC3m`);
  for (const id of fatalIds) reasons.push(`${cfg2.criteria.find((c) => c.id === id).name} d\u01B0\u1EDBi ${cfg2.fatal} \u0111i\u1EC3m (\u0111i\u1EC3m li\u1EC7t)`);
  if (fatalFlag) reasons.push("C\xF3 ng\u01B0\u1EDDi t\xEDch \u201CLo\u1EA1i ngay\u201D (b\u1EA3n quy\u1EC1n)");
  return { total, passed: reasons.length === 0, fatalIds, reasons };
}
function combine(cards, cfg2) {
  if (!cards.length) return null;
  const avg = Object.fromEntries(cfg2.criteria.map((c) => [c.id, Math.round(cards.reduce((n, k) => n + (Number(k.scores[c.id]) || 0), 0) / cards.length * 100) / 100]));
  return { ...verdictOf(avg, cfg2, cards.some((k) => k.fatal)), n: cards.length, avg };
}
var spreadIds = (cards, cfg2) => cfg2.criteria.filter((c) => {
  const v = cards.map((k) => Number(k.scores[c.id]) || 0);
  return v.length > 1 && Math.max(...v) - Math.min(...v) >= cfg2.spread;
}).map((c) => c.id);
var fmt2 = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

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
async function assertCanApprove(productId, user) {
  const [cfg2, cards] = await Promise.all([loadScoreCfg(), loadCards([productId])]);
  if (!cards) return;
  if (!cards.some((c) => c.scorer_id === user.id) && user.role !== "admin") throw new Error("B\u1EA1n c\u1EA7n ch\u1EA5m \u0111i\u1EC3m m\u1EABu n\xE0y tr\u01B0\u1EDBc khi duy\u1EC7t");
  if (cards.length < cfg2.minScorers) throw new Error(`C\u1EA7n \xEDt nh\u1EA5t ${cfg2.minScorers} ng\u01B0\u1EDDi ch\u1EA5m \u0111i\u1EC3m tr\u01B0\u1EDBc khi duy\u1EC7t (hi\u1EC7n ${cards.length}/${cfg2.minScorers})`);
  const all = combine(cards, cfg2);
  if (!all.passed && user.role !== "admin") throw new Error("M\u1EABu ch\u01B0a \u0111\u1EA1t b\u1EA3ng ch\u1EA5m \u0111i\u1EC3m \u2014 ch\u1EC9 Qu\u1EA3n l\xFD \u0111\u01B0\u1EE3c duy\u1EC7t");
}

// src/app/(dash)/rnd/score-actions.ts
async function product(id) {
  const { data } = await sb.rnd().from("products").select("id, st_code, name, stage, approval, team_id, killed_at, image_paths, line, material, stone, description, ref_url, ref_platform, ref_metrics, price_ref, expected_cost, expected_price, product_group, source_status, created_at, created_by").eq("id", id).maybeSingle();
  if (!data?.stage) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu trong quy tr\xECnh R&D");
  return data;
}
async function getScoreView(productId) {
  return attempt(async () => {
    const user = await requireActionUser();
    const [p, cfg2, cards] = await Promise.all([product(productId), loadScoreCfg(), loadCards([productId])]);
    if (!cards) throw new Error("Ch\u01B0a ch\u1EA1y migration 065 (b\u1EA3ng ch\u1EA5m \u0111i\u1EC3m) trong Supabase");
    const visible = canSeeScore(user, p.team_id, cards);
    const names = visible ? await profileNames(cards.map((c) => c.scorer_id)) : /* @__PURE__ */ new Map();
    const others = visible ? cards.filter((c) => c.scorer_id !== user.id).map((c) => ({ ...c, name: names.get(c.scorer_id) ?? "\u2014" })) : [];
    const all = visible ? combine(cards, cfg2) : null;
    const paths = (p.image_paths ?? []).slice(0, 8);
    const [signed, thumbs, collector] = await Promise.all([signImages(paths), signThumbs(paths), profileNames([p.created_by])]);
    const money3 = (v) => v === null || v === void 0 || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
    return {
      cfg: cfg2,
      count: cards.length,
      visible,
      others,
      product: {
        id: p.id,
        st_code: p.st_code,
        name: p.name,
        locked: p.stage !== "p0" || p.approval === "approved" || p.approval === "rejected" || !!p.killed_at,
        images: paths.filter((x) => signed[x]).map((x) => ({ url: signed[x], ...thumbs[x] ? { thumb: thumbs[x] } : {} })),
        info: {
          line: Array.isArray(p.line) ? p.line.join(", ") || null : p.line,
          material: p.material,
          stone: Array.isArray(p.stone) ? p.stone.join(", ") || null : p.stone,
          description: p.description,
          refUrl: p.ref_url,
          refPlatform: p.ref_platform,
          refMetrics: p.ref_metrics,
          priceRef: money3(p.price_ref),
          expectedCost: money3(p.expected_cost),
          expectedPrice: money3(p.expected_price),
          group: p.product_group ? PRODUCT_GROUPS[p.product_group] ?? null : null,
          source: p.source_status,
          createdAt: p.created_at,
          collector: p.created_by ? collector.get(p.created_by) ?? null : null
        }
      },
      mine: cards.find((c) => c.scorer_id === user.id) ?? null,
      combined: all ? { ...all, spread: spreadIds(cards, cfg2) } : null
    };
  });
}
async function saveScore(productId, scores, note, fatal) {
  return attempt(async () => {
    const user = await requireActionUser();
    const [p, cfg2] = await Promise.all([product(productId), loadScoreCfg()]);
    if (p.stage !== "p0" || p.approval === "approved" || p.approval === "rejected" || p.killed_at) throw new Error("M\u1EABu \u0111\xE3 duy\u1EC7t / t\u1EEB ch\u1ED1i / d\u1EEBng \u2014 kh\xF4ng ch\u1EA5m \u0111i\u1EC3m n\u1EEFa");
    const clean = {};
    const text2 = String(note ?? "").trim().slice(0, 1e3);
    for (const c of cfg2.criteria) {
      const v2 = Number(scores[c.id]);
      if (!Number.isInteger(v2) || v2 < 0 || v2 > 5) throw new Error(`Ch\u1EA5m \u0111\u1EE7 \u0111i\u1EC3m 0\u20135 cho \u201C${c.name}\u201D`);
      clean[c.id] = v2;
    }
    if (!text2 && cfg2.criteria.some((c) => clean[c.id] <= 1)) throw new Error("C\xF3 ti\xEAu ch\xED ch\u1EA5m 0\u20131 \u0111i\u1EC3m \u2014 ghi l\xFD do \u1EDF \xF4 Nh\u1EADn x\xE9t / Ghi ch\xFA");
    const v = verdictOf(clean, cfg2, fatal);
    const { error } = await sb.rnd().from("scorecards").upsert({
      product_id: productId,
      scorer_id: user.id,
      scores: clean,
      notes: text2 ? { all: text2 } : {},
      fatal,
      total: v.total,
      passed: v.passed,
      cfg: cfg2,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    }, { onConflict: "product_id,scorer_id" });
    if (error) throw new Error(error.message);
    await logEvent(productId, user.id, "scored");
    revalidateRnd(productId);
  });
}

// src/app/(dash)/rnd/commercial-actions.ts
init_next_cache();
init_session_worker();
init_admin();
async function saveCommercialInputs(productId, _, form) {
  const user = await requireActionUser();
  const { data: p } = await sb.rnd().from("products").select("id, team_id, stage").eq("id", productId).maybeSingle();
  if (!p || !p.stage) return { error: "Ch\u1EC9 m\u1EABu trong quy tr\xECnh R&D m\u1EDBi c\xF3 \u0111\xE1nh gi\xE1 th\u01B0\u01A1ng m\u1EA1i ho\xE1" };
  if (!isRndEditor(user) && !canApprove(user, p.team_id ?? null)) return { error: "Ch\u1EC9 Qu\u1EA3n l\xFD / R&D / tr\u01B0\u1EDFng team c\u1EE7a m\u1EABu nh\u1EADp s\u1ED1 li\u1EC7u n\xE0y" };
  const read5 = (k, min) => {
    const raw = String(form.get(k) ?? "").replace(/[.\s]/g, "").replace(",", ".").trim();
    if (!raw) return null;
    const n = Math.round(Number(raw));
    return Number.isFinite(n) && n >= min ? n : "bad";
  };
  const video = read5("video_cost", 0), ops = read5("ops_cost", 0), lead = read5("lead_days", 0), minQty = read5("min_order_qty", 1);
  if ([video, ops, lead, minQty].includes("bad")) return { error: "M\u1ED7i \xF4 ph\u1EA3i l\xE0 s\u1ED1 nguy\xEAn kh\xF4ng \xE2m (SL \u0111\u1EB7t t\u1ED1i thi\u1EC3u t\u1EEB 1)" };
  const { error } = await sb.rnd().from("products").update({ video_cost: video, ops_cost: ops, lead_days: lead, min_order_qty: minQty, updated_by: user.id }).eq("id", productId);
  if (error) return { error: error.code === "42703" || error.code === "PGRST204" ? "Ch\u01B0a ch\u1EA1y migration 039 trong Supabase" : error.message };
  revalidatePath(`/rnd/${productId}`);
  return { ok: true };
}

// src/app/(dash)/rnd/media-flow-actions.ts
init_next_cache();
init_session_worker();
init_tags();
init_admin();
async function reviewMediaWinImpl(productId, decision, entry, teamId, note, hasStock) {
  const user = await requireActionUser();
  if (!isRndEditor(user) && !user.is_team_lead) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD / R&D / tr\u01B0\u1EDFng team xem x\xE9t m\u1EABu Media WIN");
  const { data: p } = await sb.rnd().from("products").select("id, code, stage, media_review, team_id").eq("id", productId).maybeSingle();
  if (!p) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu");
  if (decision === "accept" && !isTestCode(p.code ?? "")) throw new Error("Ch\u1EC9 m\xE3 SPU test c\u1EE7a Media (T1\u2026, T2\u2026) m\u1EDBi \u0111\u01B0a v\xE0o quy tr\xECnh R&D \u0111\u01B0\u1EE3c");
  if (decision === "accept" && entry === "win" && !hasStock) throw new Error("V\xE0o th\u1EB3ng b\u1EA3ng Win ch\u1EC9 khi \u0111\xE3 c\xF3 h\xE0ng v\xE0 ngu\u1ED3n nh\u1EADp \u2014 ch\u01B0a c\xF3 th\xEC ch\u1ECDn l\xE0m l\u1EA1i t\u1EEB P1");
  if (p.stage) throw new Error("M\u1EABu \u0111\xE3 \u1EDF trong quy tr\xECnh R&D");
  const at = (/* @__PURE__ */ new Date()).toISOString();
  const review = { media_review: decision === "accept" ? "accepted" : "dismissed", media_review_by: user.id, media_review_at: at, media_review_note: note.trim() || null };
  if (decision === "dismiss") {
    const { error } = await sb.rnd().from("products").update(review).eq("id", productId);
    if (error) throw new Error(error.message);
    await logEvent(productId, user.id, "media_win_dismissed", note.trim() ? { note: [null, note.trim()] } : null);
  } else {
    const team = teamId || p.team_id || user.team_id;
    const { error } = await sb.rnd().from("products").update({
      ...review,
      entry_source: "media",
      stage: entry === "win" ? "p4" : "p1",
      stage_at: at,
      approval: "approved",
      approved_by: user.id,
      approved_at: at,
      team_id: team,
      created_by: user.id,
      updated_by: user.id
    }).eq("id", productId);
    if (error) throw new Error(error.message);
    await logEvent(productId, user.id, "media_win_accepted", { stage: [null, entry === "win" ? "p4" : "p1"], ...note.trim() ? { note: [null, note.trim()] } : {} });
    if (entry === "3d") await afterApproved(productId, user.id);
  }
  revalidateRnd(productId);
  revalidatePath("/rnd/dashboard");
}
async function reviewMediaWin(productId, decision, entry, teamId, note, hasStock = false) {
  return attempt(() => reviewMediaWinImpl(productId, decision, entry, teamId, note, hasStock));
}

// src/app/(dash)/rnd/grid-actions.ts
init_session_worker();
init_admin();
init_media();
init_pipeline_constants();
init_rnd_options();
init_pipeline();

// src/app/(dash)/rnd/pipeline-actions.ts
init_next_cache();
init_next_navigation();
init_session_worker();
init_admin();
init_pipeline_constants();
init_tags();
init_sync();
init_engine();
init_spu_code();
var ok = (r) => {
  if (r.error) throw new Error(r.error.message);
};
var now2 = () => (/* @__PURE__ */ new Date()).toISOString();
var text = (form, k) => String(form.get(k) ?? "").trim() || null;
var money2 = (v) => v === null ? null : Math.round(Number(v.replace(/[.,\s]/g, "")));
function done2(id) {
  revalidateRnd(id);
}
async function item(id) {
  const { data } = await sb.rnd().from("products").select("*").eq("id", id).maybeSingle();
  if (!data?.stage) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu trong quy tr\xECnh R&D");
  return data;
}
async function log2(productId, actorId, action, changes = null) {
  await sb.rnd().from("product_events").insert({ product_id: productId, actor_id: actorId, action, changes });
}
async function reach(id, from, to, user, note) {
  if (stageIndex(to) <= stageIndex(from)) return false;
  ok(await sb.rnd().from("products").update({ stage: to, stage_at: now2(), updated_by: user.id }).eq("id", id));
  await log2(id, user.id, "stage_changed", { stage: [from, to], ...note ? { note: [null, note] } : {} });
  return true;
}
var canWork = (u, p) => isRndEditor(u) || p.created_by === u.id;
function readCollection(form) {
  const v = {};
  for (const f of COLLECTION_FIELDS) v[f] = text(form, f);
  for (const f of MONEY_FIELDS) {
    const n = money2(v[f]);
    if (n !== null && !(n >= 0)) return { error: "Gi\xE1 ph\u1EA3i l\xE0 s\u1ED1" };
    v[f] = n;
  }
  if (!v.name) return { error: "Thi\u1EBFu t\xEAn s\u1EA3n ph\u1EA9m" };
  if (v.product_group && !(String(v.product_group) in PRODUCT_GROUPS)) return { error: "Nh\xF3m SP kh\xF4ng h\u1EE3p l\u1EC7" };
  if (v.ref_url && !/^https?:\/\//i.test(String(v.ref_url))) return { error: "Link tham kh\u1EA3o ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http(s)://" };
  return { v };
}
async function createCollection(_, form) {
  const user = await requireActionUser(["admin", "rnd"]);
  const r = readCollection(form);
  if ("error" in r) return { error: r.error };
  const submit = form.get("intent") === "submit";
  const { data, error } = await sb.rnd().from("products").insert({
    ...r.v,
    team_id: r.v.team_id ?? user.team_id,
    stage: "p0",
    stage_at: now2(),
    entry_source: "rnd",
    approval: submit ? "pending" : "draft",
    status: "researching",
    origin: "manual",
    created_by: user.id,
    updated_by: user.id
  }).select("id").single();
  if (error) return { error: error.message };
  await log2(data.id, user.id, submit ? "submitted" : "created");
  revalidatePath("/rnd");
  revalidatePath("/tasks");
  redirect(`/rnd/${data.id}?created=1`);
}
async function updateCollection(id, _, form) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canWork(user, p)) return { error: "B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n s\u1EEDa m\u1EABu n\xE0y" };
  const r = readCollection(form);
  if ("error" in r) return { error: r.error };
  const { data: old } = await sb.rnd().from("products").select("*").eq("id", id).single();
  const changes = {};
  for (const f of COLLECTION_FIELDS) if ((old[f] ?? null) !== (r.v[f] ?? null)) changes[f] = [old[f] ?? null, r.v[f] ?? null];
  if (!Object.keys(changes).length) return { ok: true };
  const { error } = await sb.rnd().from("products").update({ ...r.v, updated_by: user.id }).eq("id", id);
  if (error) return { error: error.message };
  await log2(id, user.id, "updated", changes);
  done2(id);
  return { ok: true };
}
async function submitForApprovalImpl(id) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canWork(user, p)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n g\u1EEDi duy\u1EC7t m\u1EABu n\xE0y");
  if (p.stage !== "p0") throw new Error("M\u1EABu \u0111\xE3 qua b\u01B0\u1EDBc duy\u1EC7t");
  ok(await sb.rnd().from("products").update({ approval: "pending", approval_note: null, updated_by: user.id }).eq("id", id));
  await log2(id, user.id, "submitted");
  done2(id);
}
async function decideApprovalImpl(id, approve, note) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canApprove(user, p.team_id)) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c tr\u01B0\u1EDFng team c\u1EE7a m\u1EABu \u0111\u01B0\u1EE3c duy\u1EC7t");
  if (p.stage !== "p0" || p.approval !== "pending") throw new Error("M\u1EABu kh\xF4ng \u1EDF tr\u1EA1ng th\xE1i ch\u1EDD duy\u1EC7t");
  if (!approve && !note.trim()) throw new Error("Ghi l\xFD do kh\xF4ng duy\u1EC7t");
  if (approve) await assertCanApprove(id, user);
  ok(await sb.rnd().from("products").update({
    approval: approve ? "approved" : "rejected",
    approval_note: note.trim() || null,
    approved_by: user.id,
    approved_at: now2(),
    updated_by: user.id
  }).eq("id", id));
  await log2(id, user.id, approve ? "approved" : "rejected", note.trim() ? { approval_note: [null, note.trim()] } : null);
  if (approve) await afterApproved(id, user.id);
  done2(id);
}
async function killItemImpl(id, reason) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!isRndEditor(user) && !canApprove(user, p.team_id)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n d\u1EEBng m\u1EABu");
  if (!reason.trim()) throw new Error("Ghi l\xFD do d\u1EEBng");
  ok(await sb.rnd().from("products").update({ killed_at: now2(), kill_reason: reason.trim(), status: "ended", updated_by: user.id }).eq("id", id));
  await log2(id, user.id, "killed", { kill_reason: [null, reason.trim()] });
  done2(id);
}
async function restoreItemImpl(id) {
  const user = await requireActionUser(["admin"]);
  ok(await sb.rnd().from("products").update({ killed_at: null, kill_reason: null, updated_by: user.id }).eq("id", id));
  await log2(id, user.id, "restored");
  done2(id);
}
async function startProductionImpl(id) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canWork(user, p) && !canApprove(user, p.team_id)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n");
  if (p.killed_at) throw new Error("M\u1EABu \u0111\xE3 d\u1EEBng");
  if (p.stage !== "p1") throw new Error("Ch\u1EC9 m\u1EABu \u0111\xE3 duy\u1EC7t (P1) m\u1EDBi b\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t");
  await reach(id, p.stage, "p2", user, "B\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t m\u1EABu");
  done2(id);
}
async function requestCraftVideoImpl(id) {
  const user = await requireActionUser(["admin", "rnd"]);
  const p = await item(id);
  if (stageIndex(p.stage) < stageIndex("p5")) throw new Error("Ch\u1EC9 m\u1EABu Win (P5) m\u1EDBi ch\u1ECDn quay source ch\u1EBF t\xE1c");
  if (!await requestCraftVideo(id, user.id)) throw new Error("M\u1EABu n\xE0y \u0111\xE3 c\xF3 y\xEAu c\u1EA7u quay ch\u1EBF t\xE1c");
  done2(id);
}
async function skipToImpl(id, to, note) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canApprove(user, p.team_id) && !isRndEditor(user)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n");
  if (!["p2", "p3"].includes(to)) throw new Error("Ch\u1EC9 b\u1ECF qua \u0111\u01B0\u1EE3c t\u1EDBi P3");
  if (p.stage === "p0") throw new Error("M\u1EABu c\u1EA7n \u0111\u01B0\u1EE3c duy\u1EC7t tr\u01B0\u1EDBc");
  if (!note.trim()) throw new Error("Ghi l\xFD do b\u1ECF qua b\u01B0\u1EDBc");
  await reach(id, p.stage, to, user, `B\u1ECF qua: ${note.trim()}`);
  if (to === "p2") await afterDesignPassed(id, user.id);
  if (to === "p3") {
    const { count } = await sb.rnd().from("media_requests").select("*", { count: "exact", head: true }).eq("product_id", id).neq("request_type", CRAFT_VIDEO_TYPE);
    if (!count) await sb.rnd().from("media_requests").insert({ product_id: id, request_type: HAND_VIDEO_TYPE, created_by: user.id });
  }
  done2(id);
}
async function linkSkuImpl(id, rawCode) {
  const user = await requireActionUser();
  const p = await item(id);
  if (!canWork(user, p)) throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n");
  const code = spuOf(rawCode).replace(/\s+/g, "");
  if (!/^[A-Z]{1,4}[0-9]{3,}$/.test(code)) throw new Error("M\xE3 SPU ph\u1EA3i l\xE0 1\u20134 ch\u1EEF c\xE1i + \xEDt nh\u1EA5t 3 s\u1ED1, VD N0123 (Facebook c\u1EAFt hashtag \u1EDF d\u1EA5u '-')");
  if (code !== p.code) {
    const { error } = await sb.rnd().rpc("link_code", { p_id: id, p_code: code });
    if (error) throw new Error(error.message);
  }
  const patch = { sapo_code: null, updated_by: user.id };
  if (!p.category) {
    const { data: pref } = await sb.core().from("settings").select("value").eq("key", "category_prefix").maybeSingle();
    patch.category = categoryOf(code, pref?.value ?? {}) || null;
  }
  ok(await sb.rnd().from("products").update(patch).eq("id", id));
  await log2(id, user.id, "sku_linked", { code: [p.code, code] });
  try {
    await retagPosts();
    await evaluateAll();
  } catch (e) {
    console.error("linkSku eval:", e);
  }
  done2(id);
}
async function submitForApproval(id) {
  return attempt(() => submitForApprovalImpl(id));
}
async function decideApproval(id, approve, note) {
  return attempt(() => decideApprovalImpl(id, approve, note));
}
async function killItem(id, reason) {
  return attempt(() => killItemImpl(id, reason));
}
async function restoreItem(id) {
  return attempt(() => restoreItemImpl(id));
}
async function startProduction(id) {
  return attempt(() => startProductionImpl(id));
}
async function requestCraft(id) {
  return attempt(() => requestCraftVideoImpl(id));
}
async function skipTo(id, to, note) {
  return attempt(() => skipToImpl(id, to, note));
}
async function linkSku(id, rawCode) {
  return attempt(() => linkSkuImpl(id, rawCode));
}

// src/app/(dash)/rnd/grid-actions.ts
init_engine();

// src/lib/eval/data.ts
init_server_only();
init_admin();
init_paging();
async function getEvaluation(code) {
  const { data, error } = await sb.rnd().from("evaluations").select("*").eq("code", code.toUpperCase()).maybeSingle();
  if (error) throw error;
  return data;
}

// src/lib/undo-token.ts
init_server_only();
var import_node_crypto3 = require("node:crypto");
var TTL_MS = 2 * 60 * 60 * 1e3;
var key = () => {
  const k = process.env.UNDO_TOKEN_SECRET?.trim() || process.env.CRON_SECRET?.trim();
  if (!k) throw new Error("Thi\u1EBFu UNDO_TOKEN_SECRET ho\u1EB7c CRON_SECRET (k\xFD token ho\xE0n t\xE1c)");
  return `undo:${k}`;
};
var mac = (body) => (0, import_node_crypto3.createHmac)("sha256", key()).update(body).digest("base64url");
function signUndo(userId, payload) {
  const body = Buffer.from(JSON.stringify({ u: userId, exp: Date.now() + TTL_MS, p: payload })).toString("base64url");
  return `${body}.${mac(body)}`;
}
function verifyUndo(token, userId) {
  const [body, sig] = String(token).split(".");
  const want = body ? mac(body) : "";
  if (!body || !sig || sig.length !== want.length || !(0, import_node_crypto3.timingSafeEqual)(Buffer.from(sig), Buffer.from(want))) throw new Error("D\u1EEF li\u1EC7u ho\xE0n t\xE1c kh\xF4ng h\u1EE3p l\u1EC7");
  const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (data.u !== userId) throw new Error("Ch\u1EC9 ng\u01B0\u1EDDi \u0111\xE3 xo\xE1 m\u1EDBi ho\xE0n t\xE1c \u0111\u01B0\u1EE3c");
  if (Date.now() > data.exp) throw new Error("\u0110\xE3 qu\xE1 h\u1EA1n ho\xE0n t\xE1c (2 gi\u1EDD)");
  return data.p;
}

// src/app/(dash)/rnd/grid-actions.ts
var okw = (r) => {
  if (r.error) throw new Error(r.error.message);
};
var now3 = () => (/* @__PURE__ */ new Date()).toISOString();
var isDate2 = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
var asText = (v) => v === null || v === void 0 ? null : Array.isArray(v) ? v.join(", ") || null : String(v).trim() || null;
function asNum(v, label, int2 = false) {
  const t = asText(v);
  if (t === null) return null;
  const n = Number(t.replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} ph\u1EA3i l\xE0 s\u1ED1 kh\xF4ng \xE2m`);
  return int2 ? Math.round(n) : n;
}
function asDate(v, label) {
  const t = asText(v);
  if (t !== null && !isDate2(t.slice(0, 10))) throw new Error(`${label}: ng\xE0y kh\xF4ng h\u1EE3p l\u1EC7`);
  return t ? t.slice(0, 10) : null;
}
function asStamp(v, label, old, required = false) {
  const t = asText(v);
  if (!t) {
    if (required) throw new Error(`${label} kh\xF4ng \u0111\u01B0\u1EE3c tr\u1ED1ng`);
    return null;
  }
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/.exec(t);
  if (!m) throw new Error(`${label}: ng\xE0y kh\xF4ng h\u1EE3p l\u1EC7`);
  const oldTime = old ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(old)) : "09:00";
  const iso = `${m[1]}T${m[2] ?? oldTime}:00+07:00`;
  if (Number.isNaN(Date.parse(iso))) throw new Error(`${label}: ng\xE0y kh\xF4ng h\u1EE3p l\u1EC7`);
  if (Date.parse(iso) > Date.now() + 864e5) throw new Error(`${label}: kh\xF4ng \u0111\u01B0\u1EE3c \u1EDF t\u01B0\u01A1ng lai`);
  return new Date(iso).toISOString();
}
function asLink(v) {
  const t = asText(v);
  if (t && !/^https?:\/\/|^\\\\/i.test(t)) throw new Error("Link ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http(s):// (ho\u1EB7c \\\\ \u0111\u01B0\u1EDDng d\u1EABn NAS)");
  return t;
}
async function asOption(v, key2, label) {
  const vals = optionValues((await getRndOptions())[key2]);
  const list = Array.isArray(v) ? v : asText(v) ? [asText(v)] : [];
  const bad = list.find((x) => !vals.includes(x));
  if (bad) throw new Error(`${label}: "${bad}" kh\xF4ng c\xF3 trong danh s\xE1ch (th\xEAm \u1EDF C\u1EA5u h\xECnh)`);
  return list.length ? list.join(", ") : null;
}
async function asPerson(v) {
  const t = asText(v);
  if (!t) return null;
  const { data } = await sb.core().from("profiles").select("id").eq("id", t).eq("is_active", true).maybeSingle();
  if (!data) throw new Error("Ng\u01B0\u1EDDi d\xF9ng kh\xF4ng h\u1EE3p l\u1EC7");
  return t;
}
async function product2(id) {
  const { data } = await sb.rnd().from("products").select("*").eq("id", id).maybeSingle();
  if (!data?.stage) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu trong quy tr\xECnh R&D");
  return data;
}
var canWork2 = (u, p) => isRndEditor(u) || p.created_by === u.id;
var deny = () => {
  throw new Error("B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n s\u1EEDa \xF4 n\xE0y");
};
async function updateProduct(id, user, patch, field, old) {
  const { error } = await sb.rnd().from("products").update({ ...patch, updated_by: user.id }).eq("id", id);
  if (error) throw new Error(error.message);
  const nv = Object.values(patch)[0];
  if ((old ?? null) !== (nv ?? null)) await logEvent(id, user.id, "updated", { [field]: [old ?? null, nv ?? null] });
}
var COLLECTION_TEXT = ["name", "ref_metrics", "size", "description"];
var COLLECTION_OPT = {
  ref_platform: "ref_platform",
  source_status: "source_status",
  line: "line",
  material: "material",
  stone: "stone"
};
var COLLECTION_MONEY = { price_ref: "Gi\xE1 tham kh\u1EA3o", expected_cost: "Gi\xE1 v\u1ED1n d\u1EF1 ki\u1EBFn", expected_price: "Gi\xE1 b\xE1n d\u1EF1 ki\u1EBFn" };
async function saveCollection(user, id, key2, v) {
  const p = await product2(id);
  if (key2 === "approval_note") {
    if (!canApprove(user, p.team_id)) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c tr\u01B0\u1EDFng team c\u1EE7a m\u1EABu \u0111\u01B0\u1EE3c ghi l\xFD do");
    if (p.stage !== "p0" || p.approval === "approved") throw new Error("M\u1EABu \u0111\xE3 duy\u1EC7t \u2014 kh\xF4ng ghi l\xFD do t\u1EEB ch\u1ED1i n\u1EEFa");
    okw(await sb.rnd().from("products").update({ approval_note: asText(v), updated_by: user.id }).eq("id", id));
    return;
  }
  if (key2 === "approval") {
    const to = APPROVAL_FROM_LABEL[asText(v) ?? ""];
    if (!to) throw new Error("Tr\u1EA1ng th\xE1i duy\u1EC7t kh\xF4ng h\u1EE3p l\u1EC7");
    if (to === p.approval) return;
    if (p.approval === "approved") throw new Error("M\u1EABu \u0111\xE3 duy\u1EC7t \u2014 kh\xF4ng th\u1EC3 t\u1EEB ch\u1ED1i ho\u1EB7c \u0111\u1ED5i tr\u1EA1ng th\xE1i duy\u1EC7t");
    if (to === "approved" || to === "rejected") {
      if (!canApprove(user, p.team_id)) throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD ho\u1EB7c tr\u01B0\u1EDFng team c\u1EE7a m\u1EABu \u0111\u01B0\u1EE3c duy\u1EC7t");
      if (p.stage !== "p0") throw new Error("M\u1EABu \u0111\xE3 qua b\u01B0\u1EDBc duy\u1EC7t");
      if (to === "approved") await assertCanApprove(id, user);
      if (to === "rejected" && !String(p.approval_note ?? "").trim()) throw new Error("C\u1EA7n ghi l\xFD do t\u1EEB ch\u1ED1i m\u1EABu");
      okw(await sb.rnd().from("products").update({ approval: to, approved_by: user.id, approved_at: now3(), updated_by: user.id }).eq("id", id));
      await logEvent(id, user.id, to);
      if (to === "approved") await afterApproved(id, user.id);
      return;
    }
    if (!canWork2(user, p)) deny();
    if (p.stage !== "p0") throw new Error("M\u1EABu \u0111\xE3 duy\u1EC7t \u2014 kh\xF4ng \u0111\u1ED5i v\u1EC1 nh\xE1p / ch\u1EDD duy\u1EC7t \u0111\u01B0\u1EE3c");
    okw(await sb.rnd().from("products").update({ approval: to, updated_by: user.id, ...to === "pending" ? { approval_note: null } : {} }).eq("id", id));
    await logEvent(id, user.id, to === "pending" ? "submitted" : "updated", { approval: [p.approval, to] });
    return;
  }
  if (key2 === "kill_reason") {
    if (!canWork2(user, p) && !canApprove(user, p.team_id)) deny();
    const reason = await asOption(v, "kill_reason", "L\xFD do kill");
    if (!reason && p.killed_at && user.role !== "admin") throw new Error("Ch\u1EC9 Qu\u1EA3n l\xFD m\u1EDF l\u1EA1i m\u1EABu \u0111\xE3 kill");
    okw(await sb.rnd().from("products").update({ kill_reason: reason, killed_at: reason ? p.killed_at ?? now3() : null, updated_by: user.id }).eq("id", id));
    await logEvent(id, user.id, reason ? "killed" : "restored", { kill_reason: [p.kill_reason, reason] });
    return;
  }
  if (key2 === "approved_at") {
    if (!canApprove(user, p.team_id) && !isRndEditor(user)) deny();
    if (!p.approved_at) throw new Error("M\u1EABu ch\u01B0a \u0111\u01B0\u1EE3c duy\u1EC7t");
    return updateProduct(id, user, { approved_at: asStamp(v, "Ng\xE0y duy\u1EC7t", p.approved_at, true) }, key2, p.approved_at);
  }
  if (!canWork2(user, p)) deny();
  if (key2 === "created_at") {
    await updateProduct(id, user, { created_at: asStamp(v, "Ng\xE0y ST", p.created_at, true) }, key2, p.created_at);
    if (p.code) {
      try {
        await evaluateAll();
      } catch (e) {
        console.error("evaluate after created_at:", e);
      }
    }
    return;
  }
  if (COLLECTION_TEXT.includes(key2)) {
    const t = asText(v);
    if (key2 === "name" && !t) throw new Error("T\xEAn SP kh\xF4ng \u0111\u01B0\u1EE3c tr\u1ED1ng");
    return updateProduct(id, user, { [key2]: t }, key2, p[key2]);
  }
  if (key2 === "ref_url") return updateProduct(id, user, { ref_url: asLink(v) }, key2, p.ref_url);
  if (key2 === "source_url") return updateProduct(id, user, { source_url: asLink(v) }, key2, p.source_url);
  if (key2 in COLLECTION_OPT) return updateProduct(id, user, { [key2]: await asOption(v, COLLECTION_OPT[key2], key2) }, key2, p[key2]);
  if (key2 in COLLECTION_MONEY) return updateProduct(id, user, { [key2]: asNum(v, COLLECTION_MONEY[key2], true) }, key2, p[key2]);
  if (key2 === "product_group") {
    const t = asText(v);
    const code = t ? Object.entries(PRODUCT_GROUPS).find(([, l]) => l === t)?.[0] : null;
    if (t && !code) throw new Error("Nh\xF3m SP kh\xF4ng h\u1EE3p l\u1EC7");
    return updateProduct(id, user, { product_group: code ?? null }, key2, p.product_group);
  }
  if (key2 === "team_id") {
    const t = asText(v);
    if (t) {
      const { data } = await sb.core().from("teams").select("id").eq("id", t).maybeSingle();
      if (!data) throw new Error("Team kh\xF4ng h\u1EE3p l\u1EC7");
    }
    return updateProduct(id, user, { team_id: t }, key2, p.team_id);
  }
  deny();
}
async function saveDesign(user, id, key2, v) {
  const p = await product2(id);
  const { data: t } = await sb.rnd().from("design_tasks").select("*").eq("product_id", id).maybeSingle();
  if (!t) throw new Error("M\u1EABu ch\u01B0a c\xF3 vi\u1EC7c 3D");
  const isAssignee = t.assignee_id === user.id;
  const reviewer = isRndEditor(user) || canApprove(user, p.team_id);
  const set = async (patch) => {
    const { error } = await sb.rnd().from("design_tasks").update(patch).eq("product_id", id);
    if (error) throw new Error(error.message);
  };
  if (key2 === "assignee_id") {
    if (!canWork2(user, p)) deny();
    await set({ assignee_id: await asPerson(v) });
    return logEvent(id, user.id, "design_assigned");
  }
  if (key2 === "draw_status") {
    if (!isAssignee && !isRndEditor(user)) deny();
    const s = asText(v);
    if (s === "Ho\xE0n th\xE0nh") throw new Error("\u201CHo\xE0n th\xE0nh\u201D t\u1EF1 chuy\u1EC3n khi Duy\u1EC7t 3D = \u0110\u1EA1t \u2014 ng\u01B0\u1EDDi v\u1EBD ch\u1ECDn \u201C\u0110\xE3 v\u1EBD\u201D \u0111\u1EC3 n\u1ED9p duy\u1EC7t");
    const status = s === "\u0110\xE3 v\u1EBD" ? "review" : s === "\u0110ang v\u1EBD" ? "doing" : s === "Ch\u01B0a v\u1EBD" ? "todo" : null;
    if (!status) throw new Error("Tr\u1EA1ng th\xE1i v\u1EBD kh\xF4ng h\u1EE3p l\u1EC7");
    if (t.status === "done") throw new Error("3D \u0111\xE3 \u0111\u01B0\u1EE3c duy\u1EC7t \u0110\u1EA1t");
    if (status === "review" && !t.file_url && !t.image_paths.length) throw new Error("Th\xEAm \u1EA2nh 3D ho\u1EB7c File 3D tr\u01B0\u1EDBc khi ch\u1ECDn \u201C\u0110\xE3 v\u1EBD\u201D");
    await set({ status, ...status === "review" ? { submitted_at: now3(), ...t.status === "redo" ? { review_note: null } : {} } : {} });
    await logStatus("design", id, s, user.id);
    return logEvent(id, user.id, status === "review" ? "design_submitted" : "design_started");
  }
  if (key2 === "review") {
    if (!reviewer) throw new Error("Ch\u1EC9 R&D / Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team duy\u1EC7t 3D");
    const r = REVIEW_FROM[asText(v) ?? ""];
    if (!r) throw new Error("Gi\xE1 tr\u1ECB duy\u1EC7t kh\xF4ng h\u1EE3p l\u1EC7");
    const status = r === "pass" ? "done" : r === "redo" ? "redo" : "review";
    if (r === "pass" && t.status !== "review" && t.status !== "done" && !t.file_url && !t.image_paths.length) throw new Error("Ch\u01B0a c\xF3 \u1EA2nh 3D / File 3D \u0111\u1EC3 duy\u1EC7t");
    if (r === "redo" && !String(t.review_note ?? "").trim()) throw new Error("C\u1EA7n ghi l\xFD do y\xEAu c\u1EA7u s\u1EEDa l\u1EA1i 3D");
    await set({ status, reviewed_by: user.id, ...r === "pass" ? { done_at: now3() } : {} });
    await logStatus("design", id, asText(v), user.id);
    await logEvent(id, user.id, r === "pass" ? "design_passed" : r === "redo" ? "design_redo" : "updated");
    if (r === "pass") await afterDesignPassed(id, user.id);
    return;
  }
  if (key2 === "file_url") {
    if (!isAssignee && !isRndEditor(user)) deny();
    return set({ file_url: asLink(v) });
  }
  if (key2 === "received") {
    if (!isRndEditor(user)) deny();
    return set({ created_at: asStamp(v, "Ng\xE0y ti\u1EBFp nh\u1EADn", t.created_at, true) });
  }
  if (key2 === "done_at") {
    if (!isRndEditor(user)) deny();
    return set({ done_at: asStamp(v, "Ng\xE0y ho\xE0n th\xE0nh 3D", t.done_at) });
  }
  if (key2 === "note") {
    if (!isAssignee && !reviewer) deny();
    return set({ note: asText(v) });
  }
  if (key2 === "review_note") {
    if (!reviewer) deny();
    return set({ review_note: asText(v) });
  }
  deny();
}
async function assertCostForDone(status, cost) {
  const done3 = flagged((await getRndOptions()).order_status, "done");
  if (done3.includes(status) && !(Number(cost) > 0)) throw new Error(`Nh\u1EADp Chi ph\xED SX (gi\xE1 v\u1ED1n) tr\u01B0\u1EDBc khi chuy\u1EC3n sang \u201C${status}\u201D`);
}
async function saveOrder(user, rowId, key2, v) {
  if (!isRndEditor(user)) deny();
  const id = Number(rowId);
  const { data: o2 } = await sb.rnd().from("sample_orders").select("*").eq("id", id).maybeSingle();
  if (!o2) throw new Error("Kh\xF4ng t\xECm th\u1EA5y \u0111\u01A1n");
  const set = async (patch) => {
    const { error } = await sb.rnd().from("sample_orders").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
  };
  switch (key2) {
    case "status": {
      const s = await asOption(v, "order_status", "Tr\u1EA1ng th\xE1i");
      if (!s) throw new Error("Ch\u1ECDn tr\u1EA1ng th\xE1i");
      if (s === o2.status) return;
      await assertCostForDone(s, o2.cost);
      const opts = await getRndOptions(), wasDraft = draftStatuses(opts.order_status).includes(normOrderStatus(o2.status));
      const placing = wasDraft && !draftStatuses(opts.order_status).includes(s) && !flagged(opts.order_status, "cancel").includes(s);
      if (placing && !o2.supplier) throw new Error("Ch\u1ECDn NCC (x\u01B0\u1EDFng) tr\u01B0\u1EDBc khi chuy\u1EC3n sang \u201C" + s + "\u201D (\u0111\xE3 \u0111\u1EB7t h\xE0ng)");
      await set({ status: s, ...placing ? { ordered_at: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) } : {} });
      await logEvent(o2.product_id, user.id, "sample_status", { status: [o2.status, s] });
      return afterOrderStatus(id, s, user.id);
    }
    case "ordered_at":
    case "expected_at":
    case "received_at":
      return set({ [key2]: asDate(v, "Ng\xE0y") ?? (key2 === "ordered_at" ? o2.ordered_at : null) });
    case "qty":
      return set({ qty: asNum(v, "S\u1ED1 l\u01B0\u1EE3ng", true) });
    case "weight_chi":
      return set({ weight_chi: asNum(v, "Tr\u1ECDng l\u01B0\u1EE3ng") });
    case "cost":
    case "cost_other":
    case "price":
      return set({ [key2]: asNum(v, "S\u1ED1 ti\u1EC1n", true) });
    case "unit":
      return set({ unit: await asOption(v, "unit", "\u0110\u01A1n v\u1ECB t\xEDnh") });
    case "supplier":
      return set({ supplier: await asOption(v, "supplier", "NCC") });
    case "color":
      return set({ color: await asOption(v, "color", "M\xE0u s\u1EAFc") });
    case "size":
    case "note":
      return set({ [key2]: asText(v) });
  }
  deny();
}
async function saveMedia(user, rowId, key2, v) {
  const id = Number(rowId);
  const { data: m } = await sb.rnd().from("media_requests").select("*").eq("id", id).maybeSingle();
  if (!m) throw new Error("Kh\xF4ng t\xECm th\u1EA5y y\xEAu c\u1EA7u media");
  const p = await product2(m.product_id);
  const editor = isRndEditor(user), lead = m.lead_id === user.id, mine = m.assignee_id === user.id;
  const reviewer = editor || canApprove(user, p.team_id) || lead;
  const set = async (patch) => {
    const { error } = await sb.rnd().from("media_requests").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
  };
  switch (key2) {
    case "code": {
      if (!editor && !lead) deny();
      const c = asText(v);
      if (!c) throw new Error("Nh\u1EADp m\xE3 SPU");
      unwrap(await linkSku(m.product_id, c));
      return;
    }
    case "request_type":
      if (!editor && !lead) deny();
      return set({ request_type: await asOption(v, "media_type", "Y\xEAu c\u1EA7u n\u1ED9i dung") ?? m.request_type });
    case "deadline":
      if (!editor && !lead) deny();
      return set({ deadline: asDate(v, "Deadline") });
    case "assignee_id": {
      if (!editor && !lead) deny();
      const who = await asPerson(v);
      if (who) {
        const [{ data: prof }, { data: team }] = await Promise.all([sb.core().from("profiles").select("team_id").eq("id", who).maybeSingle(), sb.core().from("teams").select("id").eq("name", RND_TEAM_NAME).maybeSingle()]);
        if (!team || prof?.team_id !== team.id) throw new Error("Ng\u01B0\u1EDDi ph\u1EE5 tr\xE1ch ph\u1EA3i l\xE0 th\xE0nh vi\xEAn team PT S\u1EA3n Ph\u1EA9m");
      }
      return set({ assignee_id: who });
    }
    case "lead_id":
      if (!editor) deny();
      return set({ lead_id: await asPerson(v) });
    case "note":
      if (!editor && !lead && !mine) deny();
      return set({ note: asText(v) });
    case "drive_url":
      if (!editor && !lead && !mine) deny();
      return set({ drive_url: asLink(v) });
    case "status": {
      if (!editor && !lead && !mine) deny();
      const s = MEDIA_STATUS_FROM[asText(v) ?? ""];
      if (!s) throw new Error("Tr\u1EA1ng th\xE1i kh\xF4ng h\u1EE3p l\u1EC7");
      if (s === "done" && !m.drive_url && !(await product2(m.product_id)).source_url) throw new Error("Nh\u1EADp Link drive file media tr\u01B0\u1EDBc khi b\xE1o Ho\xE0n th\xE0nh");
      await set({ status: s, ...s === "done" ? { done_at: now3(), approval: "pass", review_note: null } : { approval: null } });
      await logStatus("media", id, asText(v), user.id);
      await logEvent(m.product_id, user.id, s === "done" ? "media_passed" : "media_started");
      if (s === "done") await afterMediaChange(m.product_id, user.id);
      return;
    }
    case "approval": {
      if (!reviewer) throw new Error("Ch\u1EC9 R&D / Qu\u1EA3n l\xFD / tr\u01B0\u1EDFng team / tr\u01B0\u1EDFng nh\xF3m media duy\u1EC7t source");
      const r = REVIEW_FROM[asText(v) ?? ""];
      if (!r) throw new Error("Gi\xE1 tr\u1ECB duy\u1EC7t kh\xF4ng h\u1EE3p l\u1EC7");
      if (r === "pass" && !m.drive_url && !(await product2(m.product_id)).source_url) throw new Error("Ch\u01B0a c\xF3 link source \u0111\u1EC3 duy\u1EC7t");
      if (r === "redo" && !String(m.review_note ?? "").trim()) throw new Error("C\u1EA7n ghi l\xFD do y\xEAu c\u1EA7u s\u1EEDa l\u1EA1i source");
      await set({ approval: r, reviewed_by: user.id, ...r === "redo" ? { status: "doing" } : {}, ...r === "pass" && !m.done_at ? { done_at: now3() } : {} });
      await logEvent(m.product_id, user.id, r === "pass" ? "media_passed" : r === "redo" ? "media_redo" : "updated");
      return afterMediaChange(m.product_id, user.id);
    }
    case "review_note":
      if (!reviewer) deny();
      return set({ review_note: asText(v) });
    case "received_at":
      if (!editor && !lead) deny();
      return set({ received_at: asStamp(v, "Ng\xE0y ti\u1EBFp nh\u1EADn", m.received_at, true) });
    case "done_at":
      if (!editor && !lead) deny();
      return set({ done_at: asStamp(v, "Ng\xE0y ho\xE0n th\xE0nh Source", m.done_at) });
  }
  deny();
}
async function saveProductTail(table, user, id, key2, v) {
  const p = await product2(id);
  const owner = p.traffic_owner === user.id;
  const editor = isRndEditor(user) || owner;
  if (table === "win" && key2 === "decision") {
    const pick = asText(v) ?? "";
    if (pick !== COMMERCIAL_YES && pick !== COMMERCIAL_NO) throw new Error("Ch\u1ECDn Th\u01B0\u01A1ng m\u1EA1i ho\xE1 / Kh\xF4ng th\u01B0\u01A1ng m\u1EA1i ho\xE1");
    const sug = p.code ? (await getEvaluation(p.code))?.result : null;
    const r = pick === COMMERCIAL_NO ? "fail" : sug === "win_traffic" ? "win_traffic" : "win";
    const err = await decideResult(id, user, { result: r, note: p.traffic_note ?? null, handoff: r !== "fail" && !!p.source_url, toCommercial: r !== "fail" });
    if (err) throw new Error(err.includes("ghi l\xFD do") ? `${err} (\u1EDF c\u1ED9t Ghi ch\xFA duy\u1EC7t)` : err);
    return;
  }
  if (key2 === "win_qty") {
    if (!canApprove(user, p.team_id)) deny();
    return updateProduct(id, user, { win_qty: asNum(v, "SL s\u1EA3n xu\u1EA5t", true) }, key2, p.win_qty);
  }
  if (!editor) deny();
  switch (key2) {
    case "traffic_owner":
      return updateProduct(id, user, { traffic_owner: await asPerson(v) }, key2, p.traffic_owner);
    case "customer_feedback":
    case "traffic_note":
    case "lifecycle_note":
      return updateProduct(id, user, { [key2]: asText(v) }, key2, p[key2]);
    case "ads_cost":
    case "expected_cost":
    case "expected_price":
      return updateProduct(id, user, { [key2]: asNum(v, "S\u1ED1 ti\u1EC1n", true) }, key2, p[key2]);
    case "traffic_review":
    case "lifecycle_review":
      return updateProduct(id, user, { [key2]: await asOption(v, "review", "\u0110\xE1nh gi\xE1") }, key2, p[key2]);
    case "launch_date":
      return updateProduct(id, user, { launch_date: asDate(v, "Ng\xE0y m\u1EDF b\xE1n") }, key2, p.launch_date);
  }
  deny();
}
var PRODUCT_PASS = {
  name: "name",
  ref_url: "ref_url",
  material: "material",
  stone: "stone",
  line: "line",
  team: "team_id",
  group: "product_group"
};
async function productIdOf(table, rowId) {
  if (table === "orders") return (await sb.rnd().from("sample_orders").select("product_id").eq("id", Number(rowId)).single()).data?.product_id;
  if (table === "media") return (await sb.rnd().from("media_requests").select("product_id").eq("id", Number(rowId)).single()).data?.product_id;
  return rowId;
}
async function saveCellImpl(table, rowId, key2, value) {
  const user = await requireActionUser();
  if (table !== "collection" && (key2 in PRODUCT_PASS || key2 === "file_3d")) {
    const pid = await productIdOf(table, rowId);
    if (!pid) throw new Error("Kh\xF4ng t\xECm th\u1EA5y m\u1EABu");
    if (key2 === "file_3d") await saveDesign(user, pid, "file_url", value);
    else await saveCollection(user, pid, PRODUCT_PASS[key2], value);
    revalidateRnd(pid);
    return;
  }
  if (table === "collection") await saveCollection(user, rowId, key2, value);
  else if (table === "approved") {
    if (key2 !== "start") throw new Error("C\u1ED9t n\xE0y kh\xF4ng s\u1EEDa \u0111\u01B0\u1EE3c \u1EDF b\u1EA3ng \u0110\xE3 duy\u1EC7t");
    const to = asText(value);
    if (to !== "B\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t" && to !== "H\u1EE7y") throw new Error("Ch\u1EC9 ch\u1ECDn \u0111\u01B0\u1EE3c \u201CB\u1EAFt \u0111\u1EA7u s\u1EA3n xu\u1EA5t\u201D ho\u1EB7c \u201CH\u1EE7y\u201D");
    const r = to === "H\u1EE7y" ? await killItem(rowId, "H\u1EE7y \u1EDF b\u01B0\u1EDBc \u0110\xE3 duy\u1EC7t (ch\u1EDD s\u1EA3n xu\u1EA5t)") : await startProduction(rowId);
    if ("error" in r) throw new Error(r.error);
  } else if (table === "design") await saveDesign(user, rowId, key2, value);
  else if (table === "orders") await saveOrder(user, rowId, key2, value);
  else if (table === "media") await saveMedia(user, rowId, key2, value);
  else await saveProductTail(table, user, rowId, key2, value);
  revalidateRnd();
}
async function addRowImpl(table, values) {
  const user = await requireActionUser();
  let newId = null;
  if (table === "collection") {
    const full = isRndEditor(user);
    if (!full) {
      values = {
        ...values,
        price_ref: null,
        material: null,
        stone: null,
        expected_cost: null,
        expected_price: null,
        approval: "B\u1EA3n nh\xE1p",
        created_at: null,
        source_status: user.role === "media" ? "\u0110\xE3 c\xF3 source" : "Ch\u01B0a c\xF3",
        team_id: null
      };
    }
    const name = asText(values.name);
    if (!name) throw new Error("Nh\u1EADp T\xEAn SP");
    const need = [["ref_url", "Link video/s\u1EA3n ph\u1EA9m"], ["line", "D\xF2ng SP"], ["product_group", "Nh\xF3m SP"], ...full ? [["material", "Ch\u1EA5t li\u1EC7u"], ["stone", "Lo\u1EA1i \u0111\xE1"]] : []];
    const lacking = need.filter(([k]) => !asText(values[k] ?? null)).map(([, l]) => l);
    if (lacking.length) throw new Error(`Nh\u1EADp \u0111\u1EE7 c\xE1c tr\u01B0\u1EDDng b\u1EAFt bu\u1ED9c: ${lacking.join(", ")}`);
    const group = asText(values.product_group);
    const groupCode = group ? Object.entries(PRODUCT_GROUPS).find(([, l]) => l === group)?.[0] ?? null : null;
    const approval = APPROVAL_FROM_LABEL[asText(values.approval) ?? "B\u1EA3n nh\xE1p"] ?? "draft";
    if (approval === "approved" || approval === "rejected") throw new Error("B\u1EA3n ghi m\u1EDBi ch\u1EC9 l\xE0 B\u1EA3n nh\xE1p ho\u1EB7c Ch\u1EDD duy\u1EC7t");
    const { data, error } = await sb.rnd().from("products").insert({
      name,
      ref_url: asLink(values.ref_url ?? null),
      ref_platform: await asOption(values.ref_platform ?? null, "ref_platform", "Ngu\u1ED3n"),
      ref_metrics: asText(values.ref_metrics ?? null),
      price_ref: asNum(values.price_ref ?? null, "Gi\xE1 tham kh\u1EA3o", true),
      source_status: await asOption(values.source_status ?? null, "source_status", "Source") ?? "Ch\u01B0a c\xF3",
      line: await asOption(values.line ?? null, "line", "D\xF2ng SP"),
      material: await asOption(values.material ?? null, "material", "Ch\u1EA5t li\u1EC7u"),
      stone: await asOption(values.stone ?? null, "stone", "Lo\u1EA1i \u0111\xE1"),
      product_group: groupCode,
      expected_cost: asNum(values.expected_cost ?? null, "Gi\xE1 v\u1ED1n", true),
      expected_price: asNum(values.expected_price ?? null, "Gi\xE1 b\xE1n", true),
      // Mẫu do R&D thêm thuộc team R&D (PT Sản Phẩm; chọn team khác ở form thì theo form). Mẫu do vai trò khác thêm (Media…) KHÔNG gắn team: ở lại P0 (Bản nháp), không tự vào luồng P1–P2;
      // team R&D thấy mẫu đẹp thì chọn "Đã duyệt" → P1 (chưa gắn team nên trưởng team R&D nào cũng duyệt được)
      team_id: full ? asText(values.team_id ?? null) ?? (await sb.core().from("teams").select("id").eq("name", RND_TEAM_NAME).maybeSingle()).data?.id ?? user.team_id : null,
      ...asText(values.created_at ?? null) ? { created_at: asStamp(values.created_at ?? null, "Ng\xE0y ST", null) } : {},
      // Ngày ST: không nhập → giờ hiện tại
      stage: "p0",
      stage_at: now3(),
      approval,
      status: "researching",
      origin: "manual",
      entry_source: "rnd",
      created_by: user.id,
      updated_by: user.id
    }).select("id").single();
    if (error) throw new Error(error.message);
    await logEvent(data.id, user.id, approval === "pending" ? "submitted" : "created");
    newId = data.id;
  } else if (table === "orders") {
    if (!isRndEditor(user)) deny();
    const pid = asText(values.product_id ?? values.st_code ?? null);
    if (!pid) throw new Error("Ch\u1ECDn m\u1EABu (M\xE3 ST)");
    const p = await product2(pid);
    if (p.stage === "p0") throw new Error("M\u1EABu ch\u01B0a \u0111\u01B0\u1EE3c duy\u1EC7t");
    const opts = await getRndOptions();
    const status = await asOption(values.status ?? null, "order_status", "Tr\u1EA1ng th\xE1i") ?? opts.order_status.find((x) => x.flag !== "draft" && x.flag !== "cancel")?.value ?? "\u0110\xE3 \u0111\u1EB7t h\xE0ng";
    await assertCostForDone(status, asNum(values.cost ?? null, "Chi ph\xED SX", true));
    const { data, error } = await sb.rnd().from("sample_orders").insert({
      product_id: pid,
      status,
      supplier: await asOption(values.supplier ?? null, "supplier", "NCC"),
      qty: asNum(values.qty ?? null, "S\u1ED1 l\u01B0\u1EE3ng", true) ?? 1,
      unit: await asOption(values.unit ?? null, "unit", "\u0110VT"),
      color: await asOption(values.color ?? null, "color", "M\xE0u s\u1EAFc"),
      expected_at: asDate(values.expected_at ?? null, "Ng\xE0y d\u1EF1 ki\u1EBFn"),
      cost: asNum(values.cost ?? null, "Chi ph\xED SX", true),
      cost_other: asNum(values.cost_other ?? null, "Chi ph\xED kh\xE1c", true),
      price: asNum(values.price ?? null, "Gi\xE1 b\xE1n", true),
      weight_chi: asNum(values.weight_chi ?? null, "Tr\u1ECDng l\u01B0\u1EE3ng"),
      size: asText(values.size ?? null),
      note: asText(values.note ?? null),
      created_by: user.id,
      ...asText(values.ordered_at ?? null) ? { ordered_at: asDate(values.ordered_at ?? null, "Ng\xE0y \u0111\u1EB7t h\xE0ng") } : {}
      // không nhập → hôm nay (mặc định DB)
    }).select("id").single();
    if (error) throw new Error(error.message);
    newId = data.id;
    await logStatus("order", data.id, status, user.id);
    await logEvent(pid, user.id, "sample_ordered");
    await afterOrderStatus(data.id, status, user.id);
  } else if (table === "media") {
    const pid = asText(values.product_id ?? values.st_code ?? null);
    if (!pid) throw new Error("Ch\u1ECDn m\u1EABu (M\xE3 ST)");
    const p = await product2(pid);
    if (!isRndEditor(user) && !canApprove(user, p.team_id) && user.role !== "media") deny();
    if (p.stage === "p0") throw new Error("M\u1EABu ch\u01B0a \u0111\u01B0\u1EE3c duy\u1EC7t");
    const type = await asOption(values.request_type ?? null, "media_type", "Y\xEAu c\u1EA7u n\u1ED9i dung") ?? "Quay s\u1EA3n ph\u1EA9m";
    const { data, error } = await sb.rnd().from("media_requests").insert({
      product_id: pid,
      request_type: type,
      deadline: asDate(values.deadline ?? null, "Deadline"),
      assignee_id: await asPerson(values.assignee_id ?? null),
      lead_id: await asPerson(values.lead_id ?? null),
      drive_url: asLink(values.drive_url ?? null),
      note: asText(values.note ?? null),
      created_by: user.id,
      ...asText(values.received_at ?? null) ? { received_at: asStamp(values.received_at ?? null, "Ng\xE0y ti\u1EBFp nh\u1EADn", null) } : {}
    }).select("id").single();
    if (error) throw new Error(error.message);
    newId = data.id;
    await logEvent(pid, user.id, "media_assigned", { request_type: [null, type] });
  } else deny();
  revalidateRnd();
  return newId;
}
var MAX_SNAP_CHARS = 3e5;
async function logRows(entity, ids) {
  if (!ids.length) return [];
  const q = sb.rnd().from("status_log").select("*").in("entity_id", ids.map(String));
  const { data } = await (Array.isArray(entity) ? q.in("entity", entity) : q.eq("entity", entity));
  return data ?? [];
}
async function deleteRowsImpl(table, rowIds) {
  const user = await requireActionUser();
  if (!rowIds.length) return { restore: null, note: null };
  if (rowIds.length > 200) throw new Error("Xo\xE1 t\u1ED1i \u0111a 200 b\u1EA3n ghi m\u1ED7i l\u1EA7n");
  const touched = /* @__PURE__ */ new Set();
  let snap = null;
  let note = null;
  if (table === "collection") {
    const { data: ps } = await sb.rnd().from("products").select("*").in("id", rowIds).not("stage", "is", null);
    if ((ps ?? []).length !== rowIds.length) throw new Error("C\xF3 b\u1EA3n ghi kh\xF4ng c\xF2n t\u1ED3n t\u1EA1i \u2014 t\u1EA3i l\u1EA1i trang");
    const bad = ps.filter((p) => !canDeleteProduct(user, p)).map((p) => p.st_code ?? p.name);
    if (bad.length) throw new Error(`Kh\xF4ng xo\xE1 \u0111\u01B0\u1EE3c ${bad.join(", ")}: m\u1EABu \u0111\xE3 duy\u1EC7t ch\u1EC9 Qu\u1EA3n l\xFD xo\xE1 (ho\u1EB7c d\xF9ng c\u1ED9t L\xFD do kill)`);
    const ids = ps.map((p) => p.id);
    const [{ data: d }, { data: o2 }, { data: m }, { data: ev }, dec, hand, sess] = await Promise.all([
      sb.rnd().from("design_tasks").select("*").in("product_id", ids),
      sb.rnd().from("sample_orders").select("*").in("product_id", ids),
      sb.rnd().from("media_requests").select("*").in("product_id", ids),
      sb.rnd().from("product_events").select("*").in("product_id", ids),
      sb.rnd().from("decisions").select("id", { count: "exact", head: true }).in("product_id", ids),
      sb.rnd().from("handoffs").select("id", { count: "exact", head: true }).in("product_id", ids),
      sb.rnd().from("test_sessions").select("id", { count: "exact", head: true }).in("product_id", ids)
    ]);
    if (dec.count || hand.count || sess.count) note = "M\u1EABu \u0111\xE3 c\xF3 k\u1EBFt lu\u1EADn / phi\xEAn test / \u0111\u1EA9y m\u1EABu \u0110VKD n\xEAn kh\xF4ng ho\xE0n t\xE1c \u0111\u01B0\u1EE3c vi\u1EC7c xo\xE1 n\xE0y";
    else {
      const log3 = [...await logRows("order", (o2 ?? []).map((x) => x.id)), ...await logRows("media", (m ?? []).map((x) => x.id)), ...await logRows(["design", "product"], ids)];
      snap = { table, products: ps, design: d ?? [], orders: o2 ?? [], media: m ?? [], log: log3, events: ev ?? [] };
    }
    const { error } = await sb.rnd().from("products").delete().in("id", ids);
    if (error) throw new Error(error.message);
    await Promise.all([
      sb.rnd().from("status_log").delete().eq("entity", "order").in("entity_id", (o2 ?? []).map((x) => String(x.id))),
      sb.rnd().from("status_log").delete().eq("entity", "media").in("entity_id", (m ?? []).map((x) => String(x.id))),
      sb.rnd().from("status_log").delete().in("entity", ["design", "product"]).in("entity_id", ids)
    ]);
    if (!snap && !note) note = "Kh\xF4ng ho\xE0n t\xE1c \u0111\u01B0\u1EE3c";
  } else if (table === "design") {
    if (!isRndEditor(user)) deny();
    const { data: d } = await sb.rnd().from("design_tasks").select("*").in("product_id", rowIds);
    snap = { table, design: d ?? [], log: await logRows("design", rowIds) };
    const { error } = await sb.rnd().from("design_tasks").delete().in("product_id", rowIds);
    if (error) throw new Error(error.message);
    await sb.rnd().from("status_log").delete().eq("entity", "design").in("entity_id", rowIds);
    for (const x of d ?? []) {
      await logEvent(x.product_id, user.id, "design_deleted");
      touched.add(x.product_id);
    }
  } else if (table === "orders") {
    if (!isRndEditor(user)) deny();
    const ids = rowIds.map(Number);
    const { data: o2 } = await sb.rnd().from("sample_orders").select("*").in("id", ids);
    snap = { table, orders: o2 ?? [], log: await logRows("order", rowIds) };
    const { error } = await sb.rnd().from("sample_orders").delete().in("id", ids);
    if (error) throw new Error(error.message);
    await sb.rnd().from("status_log").delete().eq("entity", "order").in("entity_id", rowIds);
    for (const x of o2 ?? []) {
      await logEvent(x.product_id, user.id, "order_deleted", { order: [x.id, null] });
      touched.add(x.product_id);
    }
  } else if (table === "media") {
    const ids = rowIds.map(Number);
    const { data: ms } = await sb.rnd().from("media_requests").select("*").in("id", ids);
    if (!isRndEditor(user) && (ms ?? []).some((x) => x.lead_id !== user.id)) deny();
    snap = { table, media: ms ?? [], log: await logRows("media", rowIds) };
    const { error } = await sb.rnd().from("media_requests").delete().in("id", ids);
    if (error) throw new Error(error.message);
    await sb.rnd().from("status_log").delete().eq("entity", "media").in("entity_id", rowIds);
    for (const x of ms ?? []) {
      await logEvent(x.product_id, user.id, "media_deleted", { request_type: [x.request_type, null] });
      touched.add(x.product_id);
    }
    for (const pid of touched) await afterMediaChange(pid, user.id);
  } else deny();
  for (const pid of touched) revalidateRnd(pid);
  revalidateRnd();
  if (snap && JSON.stringify(snap).length > MAX_SNAP_CHARS) {
    snap = null;
    note = "D\u1EEF li\u1EC7u qu\xE1 l\u1EDBn n\xEAn kh\xF4ng ho\xE0n t\xE1c \u0111\u01B0\u1EE3c vi\u1EC7c xo\xE1 n\xE0y";
  }
  return { restore: snap ? signUndo(user.id, snap) : null, note };
}
async function restoreRowsImpl(table, token) {
  const user = await requireActionUser();
  const snap = verifyUndo(token, user.id);
  if (snap.table !== table) throw new Error("D\u1EEF li\u1EC7u ho\xE0n t\xE1c kh\xF4ng thu\u1ED9c b\u1EA3ng n\xE0y");
  if (table === "collection") {
    if (!(snap.products ?? []).every((p) => canDeleteProduct(user, p))) deny();
  } else if (table === "media") {
    if (!isRndEditor(user) && !(snap.media ?? []).every((m) => m.lead_id === user.id)) deny();
  } else if (!isRndEditor(user)) deny();
  const fail2 = (e) => {
    throw new Error(e.code === "23503" ? "Kh\xF4ng kh\xF4i ph\u1EE5c \u0111\u01B0\u1EE3c: m\u1EABu li\xEAn quan \u0111\xE3 b\u1ECB xo\xE1" : e.code === "23505" ? "Kh\xF4ng kh\xF4i ph\u1EE5c \u0111\u01B0\u1EE3c: \u0111\xE3 c\xF3 b\u1EA3n ghi tr\xF9ng m\xE3" : e.message);
  };
  const idMap = {};
  const orderMap = {}, mediaMap = {};
  const insertAuto = async (tbl, rows, store, tweak) => {
    for (const r of rows) {
      const { id, ...rest } = r;
      const { data, error } = await sb.rnd().from(tbl).insert(tweak ? tweak(rest) : rest).select("id").single();
      if (error) fail2(error);
      store[String(id)] = String(data.id);
    }
  };
  const insertPlain = async (tbl, rows) => {
    if (!rows.length) return;
    const { error } = await sb.rnd().from(tbl).insert(rows);
    if (error) fail2(error);
  };
  const noId = (rows) => rows.map(({ id: _id, ...rest }) => rest);
  await insertPlain("products", snap.products ?? []);
  await insertPlain("design_tasks", snap.design ?? []);
  await insertAuto("sample_orders", snap.orders ?? [], orderMap);
  const keepOrders = /* @__PURE__ */ new Set();
  const ref = (snap.media ?? []).map((m) => m.sample_order_id).filter((x) => typeof x === "number" && !orderMap[String(x)]);
  if (ref.length) {
    const { data } = await sb.rnd().from("sample_orders").select("id").in("id", ref);
    for (const x of data ?? []) keepOrders.add(String(x.id));
  }
  await insertAuto("media_requests", snap.media ?? [], mediaMap, (r) => {
    const so = r.sample_order_id == null ? null : String(r.sample_order_id);
    return { ...r, sample_order_id: so && orderMap[so] ? Number(orderMap[so]) : so && keepOrders.has(so) ? Number(so) : null };
  });
  const log3 = (snap.log ?? []).map((l) => {
    const e = String(l.entity_id);
    return { ...l, entity_id: l.entity === "order" ? orderMap[e] ?? e : l.entity === "media" ? mediaMap[e] ?? e : e };
  });
  await insertPlain("status_log", noId(log3));
  await insertPlain("product_events", noId(snap.events ?? []));
  Object.assign(idMap, table === "orders" ? orderMap : table === "media" ? mediaMap : {});
  for (const x of snap.products ?? []) await logEvent(String(x.id), user.id, "restored_deleted");
  revalidateRnd();
  return { map: idMap };
}
async function imageTarget(kind, rowId, user) {
  if (kind === "product") {
    const p = await product2(rowId);
    if (!canWork2(user, p)) deny();
    return { table: "products", col: "image_paths", match: { id: rowId }, prefix: `${rowId}/`, current: p.image_paths };
  }
  if (kind === "design") {
    const { data: t } = await sb.rnd().from("design_tasks").select("assignee_id, image_paths").eq("product_id", rowId).maybeSingle();
    if (!t || t.assignee_id !== user.id && !isRndEditor(user)) deny();
    return { table: "design_tasks", col: "image_paths", match: { product_id: rowId }, prefix: `${rowId}/3d/`, current: t.image_paths };
  }
  const { data: m } = await sb.rnd().from("media_requests").select("product_id, assignee_id, lead_id, photo_paths").eq("id", Number(rowId)).maybeSingle();
  if (!m || m.assignee_id !== user.id && m.lead_id !== user.id && !isRndEditor(user)) deny();
  return { table: "media_requests", col: "photo_paths", match: { id: Number(rowId) }, prefix: `${m.product_id}/media-${rowId}/`, current: m.photo_paths };
}
async function createGridUploadImpl(kind, rowId, fileName) {
  const user = await requireActionUser();
  const t = await imageTarget(kind, rowId, user);
  return createUploadTicket(newImagePath(t.prefix, fileName));
}
async function attachGridImageImpl(kind, rowId, path) {
  const user = await requireActionUser();
  const t = await imageTarget(kind, rowId, user);
  if (!path.startsWith(t.prefix)) throw new Error("\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7");
  await sb.rnd().from(t.table).update({ [t.col]: [...t.current, path] }).match(t.match);
  revalidateRnd();
}
async function removeGridImageImpl(kind, rowId, path) {
  const user = await requireActionUser();
  const t = await imageTarget(kind, rowId, user);
  await sb.rnd().from(t.table).update({ [t.col]: t.current.filter((x) => x !== path) }).match(t.match);
  revalidateRnd();
}
async function setGridImagesImpl(kind, rowId, paths) {
  const user = await requireActionUser();
  const t = await imageTarget(kind, rowId, user);
  if (paths.length > 100 || paths.some((p) => typeof p !== "string" || !p.startsWith(t.prefix) || p.includes(".."))) throw new Error("\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7");
  await sb.rnd().from(t.table).update({ [t.col]: paths }).match(t.match);
  revalidateRnd();
}
async function saveCell(table, rowId, key2, value) {
  return attempt(() => saveCellImpl(table, rowId, key2, value));
}
async function addRow(table, values) {
  return attempt(() => addRowImpl(table, values));
}
async function deleteRows(table, rowIds) {
  return attempt(() => deleteRowsImpl(table, rowIds));
}
async function restoreRows(table, token) {
  return attempt(() => restoreRowsImpl(table, token));
}
async function setGridImages(kind, rowId, paths) {
  return attempt(() => setGridImagesImpl(kind, rowId, paths));
}
async function createGridUpload(kind, rowId, fileName) {
  return attempt(() => createGridUploadImpl(kind, rowId, fileName));
}
async function attachGridImage(kind, rowId, path) {
  return attempt(() => attachGridImageImpl(kind, rowId, path));
}
async function removeGridImage(kind, rowId, path) {
  return attempt(() => removeGridImageImpl(kind, rowId, path));
}

// src/app/(dash)/rnd/actions.ts
init_next_cache();
init_next_navigation();
init_session_worker();
init_admin();
init_rnd();
init_media();
init_kpi_constants();
init_engine();
init_sync();
init_nest();
init_tags();
async function refreshTagsAndEval() {
  try {
    await retagPosts();
    await evaluateAll();
  } catch (e) {
    console.error("refreshTagsAndEval:", e);
  }
}
var EDITORS = ["admin", "rnd"];
function readForm(form) {
  const v = {};
  for (const f of RND_FIELDS) {
    const raw = String(form.get(f) ?? "").trim();
    v[f] = raw === "" ? null : raw;
  }
  if (v.code) v.code = v.code.replace(/^#/, "").replace(/\s+/g, "").toUpperCase();
  v.sapo_code = null;
  return v;
}
function validate(v) {
  if (!v.code) return "Thi\u1EBFu m\xE3 m\u1EABu";
  if (!/^[A-Z]{1,4}[0-9]{3,}$/.test(v.code)) return "M\xE3 m\u1EABu ph\u1EA3i l\xE0 1\u20134 ch\u1EEF c\xE1i + \xEDt nh\u1EA5t 3 s\u1ED1, VD RD001 ho\u1EB7c D0123 (Facebook c\u1EAFt hashtag \u1EDF d\u1EA5u '-')";
  if (!v.name) return "Thi\u1EBFu t\xEAn m\u1EABu";
  if (v.status && !(v.status in RND_STATUS)) return "Tr\u1EA1ng th\xE1i kh\xF4ng h\u1EE3p l\u1EC7";
  if (v.source_url && !/^https?:\/\//i.test(v.source_url)) return "Link Source ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://";
  return null;
}
async function logHistory(productId, actorId, action, changes) {
  await sb.rnd().from("product_events").insert({ product_id: productId, actor_id: actorId, action, changes });
}
async function createRndProduct(_, form) {
  return viaNest("RND", "createRndProduct", [_, form], () => createRndProductLocal(_, form));
}
async function createRndProductLocal(_, form) {
  const user = await requireActionUser([...EDITORS]);
  const v = readForm(form);
  const err = validate(v);
  if (err) return { error: err };
  if (!v.category) {
    const { data: pref } = await sb.core().from("settings").select("value").eq("key", "category_prefix").maybeSingle();
    v.category = categoryOf(v.code, pref?.value ?? {});
  }
  const { data, error } = await sb.rnd().from("products").insert({ ...v, status: v.status ?? "researching", created_by: user.id, updated_by: user.id }).select("id").single();
  if (error) return { error: error.code === "23505" ? `M\xE3 ${v.code} \u0111\xE3 t\u1ED3n t\u1EA1i` : error.message };
  await logHistory(data.id, user.id, "created", null);
  await refreshTagsAndEval();
  revalidatePath("/rnd");
  redirect(`/rnd/${data.id}?created=1`);
}
async function updateRndProduct(id, _, form) {
  return viaNest("RND", "updateRndProduct", [id, _, form], () => updateRndProductLocal(id, _, form));
}
async function updateRndProductLocal(id, _, form) {
  const user = await requireActionUser([...EDITORS]);
  const v = readForm(form);
  const err = validate(v);
  if (err) return { error: err };
  const { data: old } = await sb.rnd().from("products").select("*").eq("id", id).maybeSingle();
  if (!old) return { error: "Kh\xF4ng t\xECm th\u1EA5y m\u1EABu" };
  const changes = {};
  for (const f of RND_FIELDS) if ((old[f] ?? null) !== (v[f] ?? null)) changes[f] = [old[f] ?? null, v[f] ?? null];
  if (!Object.keys(changes).length) return { ok: true };
  const { error } = await sb.rnd().from("products").update({ ...v, updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", id);
  if (error) return { error: error.code === "23505" ? `M\xE3 ${v.code} \u0111\xE3 t\u1ED3n t\u1EA1i` : error.message };
  await logHistory(id, user.id, "status" in changes && Object.keys(changes).length === 1 ? "status_changed" : "updated", changes);
  if ("code" in changes || "sapo_code" in changes) await refreshTagsAndEval();
  revalidatePath("/rnd");
  revalidatePath(`/rnd/${id}`);
  return { ok: true };
}
async function createImageUpload(productId, fileName) {
  return viaNest("RND", "createImageUpload", [productId, fileName], async () => {
    await requireActionUser([...EDITORS]);
    return createUploadTicket(newImagePath(`${productId}/`, fileName));
  });
}
async function attachImage(productId, path) {
  return viaNest("RND", "attachImage", [productId, path], () => attachImageLocal(productId, path));
}
async function attachImageLocal(productId, path) {
  const user = await requireActionUser([...EDITORS]);
  if (!path.startsWith(`${productId}/`)) throw new Error("\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7");
  const { data } = await sb.rnd().from("products").select("image_paths").eq("id", productId).single();
  const { error } = await sb.rnd().from("products").update({ image_paths: [...data?.image_paths ?? [], path], updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", productId);
  if (error) throw new Error(error.message);
  await logHistory(productId, user.id, "image_added", null);
  revalidatePath(`/rnd/${productId}`);
  revalidatePath("/rnd");
}
async function removeImage(productId, path) {
  return viaNest("RND", "removeImage", [productId, path], () => removeImageLocal(productId, path));
}
async function removeImageLocal(productId, path) {
  const user = await requireActionUser([...EDITORS]);
  const { data } = await sb.rnd().from("products").select("image_paths").eq("id", productId).single();
  await sb.rnd().from("products").update({ image_paths: (data?.image_paths ?? []).filter((p) => p !== path), updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", productId);
  await removeFiles([path]).catch((e) => console.error("removeImage:", e));
  await logHistory(productId, user.id, "image_removed", null);
  revalidatePath(`/rnd/${productId}`);
  revalidatePath("/rnd");
}
var isDate3 = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
async function startTest(productId, _, form) {
  return viaNest("RND", "startTest", [productId, _, form], () => startTestLocal(productId, _, form));
}
async function startTestLocal(productId, _, form) {
  const user = await requireActionUser([...EDITORS]);
  const goal = String(form.get("goal_code") ?? "");
  const start = String(form.get("start_date") ?? ""), end = String(form.get("end_date") ?? "");
  if (!goal) return { error: "Ch\u1ECDn m\u1EE5c ti\xEAu test" };
  if (!isDate3(start) || !isDate3(end)) return { error: "Ng\xE0y b\u1EAFt \u0111\u1EA7u/k\u1EBFt th\xFAc kh\xF4ng h\u1EE3p l\u1EC7" };
  if (end < start) return { error: "Ng\xE0y k\u1EBFt th\xFAc ph\u1EA3i sau ng\xE0y b\u1EAFt \u0111\u1EA7u" };
  let raw;
  try {
    raw = JSON.parse(String(form.get("rules") ?? "[]"));
  } catch {
    return { error: "\u0110i\u1EC1u ki\u1EC7n KPI kh\xF4ng h\u1EE3p l\u1EC7" };
  }
  const rules = parseRules(raw);
  if (typeof rules === "string") return { error: rules };
  const minDays = Math.round(Number(form.get("min_days"))), minViews = Math.round(Number(form.get("min_views")));
  if (!(minDays >= 0) || !(minViews >= 0)) return { error: "\u0110i\u1EC1u ki\u1EC7n \u0111\u1EE7 d\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7" };
  const scope = String(form.get("sales_scope") ?? "all");
  const pageIds = form.getAll("page_ids").map(String).filter(Boolean);
  const channels = form.getAll("channels").map(String).filter(Boolean);
  if (scope === "pages" && !pageIds.length) return { error: 'Ch\u1ECDn \xEDt nh\u1EA5t 1 Trang cho ph\u1EA1m vi "Ch\u1EC9 \u0111\u01A1n t\u1EEB Trang test"' };
  if (scope === "channels" && !channels.length) return { error: "Ch\u1ECDn \xEDt nh\u1EA5t 1 k\xEAnh b\xE1n" };
  if (!["all", "pages", "channels"].includes(scope)) return { error: "Ph\u1EA1m vi s\u1ED1 b\xE1n kh\xF4ng h\u1EE3p l\u1EC7" };
  const templateId = String(form.get("template_id") ?? "") || null;
  const { error } = await sb.rnd().from("test_sessions").insert({
    product_id: productId,
    goal_code: goal,
    template_id: templateId,
    campaign: String(form.get("campaign") ?? "").trim() || null,
    start_date: start,
    end_date: end,
    sales_scope: scope,
    page_ids: scope === "pages" ? pageIds : [],
    channels: scope === "channels" ? channels : [],
    rules,
    match: form.get("match") === "any" ? "any" : "all",
    min_days: minDays,
    min_views: minViews,
    note: String(form.get("note") ?? "").trim() || null,
    created_by: user.id
  });
  if (error) return { error: error.code === "23505" ? "M\u1EABu n\xE0y \u0111ang c\xF3 phi\xEAn test ch\u1EA1y \u2014 k\u1EBFt th\xFAc phi\xEAn c\u0169 tr\u01B0\u1EDBc" : error.message };
  await sb.rnd().from("products").update({ status: "testing", updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", productId);
  await logHistory(productId, user.id, "test_started", { goal: [null, goal], dates: [null, `${start} \u2192 ${end}`] });
  revalidatePath(`/rnd/${productId}`);
  revalidatePath("/rnd");
  return { ok: true };
}
async function endTest(sessionId) {
  return viaNest("RND", "endTest", [sessionId], () => endTestLocal(sessionId));
}
async function endTestLocal(sessionId) {
  const user = await requireActionUser([...EDITORS]);
  const { data: s, error } = await sb.rnd().from("test_sessions").update({ status: "ended", ended_at: (/* @__PURE__ */ new Date()).toISOString(), updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", sessionId).eq("status", "running").select("product_id").single();
  if (error) throw new Error("Kh\xF4ng k\u1EBFt th\xFAc \u0111\u01B0\u1EE3c phi\xEAn (c\xF3 th\u1EC3 \u0111\xE3 k\u1EBFt th\xFAc tr\u01B0\u1EDBc \u0111\xF3)");
  await sb.rnd().from("products").update({ status: "ended", updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", s.product_id);
  await logHistory(s.product_id, user.id, "test_ended", null);
  revalidatePath(`/rnd/${s.product_id}`);
  revalidatePath("/rnd");
}
async function updateSession(sessionId, patch) {
  return viaNest("RND", "updateSession", [sessionId, patch], () => updateSessionLocal(sessionId, patch));
}
async function updateSessionLocal(sessionId, patch) {
  const user = await requireActionUser([...EDITORS]);
  const { data: old } = await sb.rnd().from("test_sessions").select("product_id, start_date, end_date, note").eq("id", sessionId).single();
  if (!old) throw new Error("Kh\xF4ng t\xECm th\u1EA5y phi\xEAn test");
  if (patch.end_date !== void 0 && (!isDate3(patch.end_date) || patch.end_date < old.start_date)) throw new Error("Ng\xE0y k\u1EBFt th\xFAc kh\xF4ng h\u1EE3p l\u1EC7");
  const { error } = await sb.rnd().from("test_sessions").update({ ...patch, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", sessionId);
  if (error) throw new Error(error.message);
  const changes = {};
  if (patch.end_date !== void 0 && patch.end_date !== old.end_date) changes.end_date = [old.end_date, patch.end_date];
  if (patch.note !== void 0 && patch.note !== old.note) changes.note = [old.note, patch.note];
  if (Object.keys(changes).length) await logHistory(old.product_id, user.id, "test_updated", changes);
  revalidatePath(`/rnd/${old.product_id}`);
}
async function cancelSession(sessionId) {
  return viaNest("RND", "cancelSession", [sessionId], () => cancelSessionLocal(sessionId));
}
async function cancelSessionLocal(sessionId) {
  const user = await requireActionUser(["admin"]);
  const { data: s } = await sb.rnd().from("test_sessions").select("product_id, status").eq("id", sessionId).single();
  if (!s) throw new Error("Kh\xF4ng t\xECm th\u1EA5y phi\xEAn test");
  const { count: decided } = await sb.rnd().from("decisions").select("*", { count: "exact", head: true }).eq("session_id", sessionId);
  if (decided) throw new Error("Phi\xEAn \u0111\xE3 c\xF3 k\u1EBFt qu\u1EA3 x\xE1c nh\u1EADn \u2014 kh\xF4ng th\u1EC3 hu\u1EF7");
  await sb.rnd().from("test_sessions").delete().eq("id", sessionId);
  const { count } = await sb.rnd().from("test_sessions").select("*", { count: "exact", head: true }).eq("product_id", s.product_id);
  if (!count) await sb.rnd().from("products").update({ status: "researching", updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", s.product_id);
  await logHistory(s.product_id, user.id, "test_cancelled", null);
  revalidatePath(`/rnd/${s.product_id}`);
  revalidatePath("/rnd");
}
async function setAgeOverride(productId, age) {
  return viaNest("RND", "setAgeOverride", [productId, age], () => setAgeOverrideLocal(productId, age));
}
async function setAgeOverrideLocal(productId, age) {
  const user = await requireActionUser([...EDITORS]);
  const { data: old } = await sb.rnd().from("products").select("age_override").eq("id", productId).single();
  await sb.rnd().from("products").update({ age_override: age, updated_by: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", productId);
  await logHistory(productId, user.id, "age_changed", { age_override: [old?.age_override ?? null, age] });
  await evaluateAll();
  revalidatePath(`/rnd/${productId}`);
  revalidatePath("/");
}
async function confirmResult(productId, _, form) {
  return viaNest("RND", "confirmResult", [productId, _, form], () => confirmResultLocal(productId, _, form));
}
async function confirmResultLocal(productId, _, form) {
  const user = await requireActionUser();
  const result = String(form.get("result") ?? "");
  if (!["win", "win_traffic", "win_sp", "fail"].includes(result)) return { error: "Ch\u1ECDn k\u1EBFt qu\u1EA3" };
  const qtyRaw = String(form.get("win_qty") ?? "").trim();
  const err = await decideResult(productId, user, {
    result,
    note: String(form.get("note") ?? "").trim() || null,
    winQty: qtyRaw ? Math.round(Number(qtyRaw)) : void 0,
    handoff: form.get("handoff") === "1",
    handoffNote: String(form.get("handoff_note") ?? "").trim() || null,
    toCommercial: form.get("commercial") === "1" && result !== "fail"
    // duyệt thương mại hoá ở trang mẫu: sang thẳng P6
  });
  return err ? { error: err } : { ok: true };
}

// src/app/register/actions.ts
var import_node_crypto4 = require("node:crypto");
init_next_navigation();
init_cache_tags();

// src/lib/form-str.ts
function formStr(form, name) {
  const v = form.get(name) ?? form.get(`_1_${name}`);
  return typeof v === "string" ? v : "";
}

// src/app/register/actions.ts
init_admin();
async function captchaOk(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token })
    });
    return !!(await res.json()).success;
  } catch {
    return false;
  }
}
async function register(form) {
  const { viaNestPublic: viaNestPublic2 } = await Promise.resolve().then(() => (init_nest(), nest_exports));
  return viaNestPublic2("register", [form], () => registerLocal(form));
}
async function registerLocal(form) {
  const email = formStr(form, "email").trim().toLowerCase();
  const fullName = formStr(form, "full_name").trim().slice(0, 80);
  const password = formStr(form, "password");
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) redirect("/register?error=email");
  if (!fullName) redirect("/register?error=name");
  const teamId = formStr(form, "team_id");
  const { data: team } = /^[0-9a-f-]{36}$/i.test(teamId) ? await sb.core().from("teams").select("id").eq("id", teamId).eq("is_active", true).maybeSingle() : { data: null };
  if (!team) redirect("/register?error=team");
  if (password.length < 8) redirect("/register?error=password");
  if (password !== formStr(form, "confirm")) redirect("/register?error=confirm");
  if (!await captchaOk(formStr(form, "cf-turnstile-response"))) redirect("/register?error=captcha");
  const id = (0, import_node_crypto4.randomUUID)();
  const { error } = await sb.core().from("profiles").insert({ id, email, full_name: fullName, role: "media", is_active: false, team_id: team.id });
  if (error) {
    if (error.code !== "23505") redirect("/register?error=fail");
    const { data: old } = await sb.core().from("profiles").select("is_active, approved_at").eq("email", email).maybeSingle();
    if (old && !old.is_active && !old.approved_at) redirect("/register?error=pending");
    redirect("/register?error=exists");
  }
  try {
    await createCredential(id, password);
  } catch {
    await sb.core().from("profiles").delete().eq("id", id);
    redirect("/register?error=fail");
  }
  bust(TAG.profiles);
  redirect("/login?registered=1");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  NestRedirect,
  addRow,
  addTeamTags,
  addYouTubeChannels,
  assignHandoff,
  attachGridImage,
  attachImage,
  attachPostCode,
  buildVideoTable,
  cancelHandoff,
  cancelSession,
  changeOwnPassword,
  claimPage,
  compareVideoTable,
  confirmResult,
  connectPages,
  createChatImageUpload,
  createCollection,
  createGridUpload,
  createImageUpload,
  createPushRequest,
  createRndProduct,
  createTestCodeAction,
  createUser,
  createVideoRequest,
  deactivateChannel,
  decideApproval,
  deletePushRequest,
  deleteRows,
  detachPostCode,
  endTest,
  fetchOlderProductMessages,
  fetchProductMessages,
  getGridPrefs,
  getScoreView,
  importInventory,
  importInventoryParsed,
  importProductImages,
  importProductImagesParsed,
  importReceipts,
  importSales,
  killItem,
  linkPostProduct,
  linkSku,
  linkSpuAction,
  loadChannelBreakdown,
  logoutAll,
  moveHandoff,
  mutUserAls,
  recallProductMessage,
  rediscoverChannels,
  register,
  rejectUser,
  releasePage,
  removeGridImage,
  removeImage,
  removeTeamTag,
  requestCraft,
  resetPassword,
  restoreItem,
  restoreRows,
  reviewMediaWin,
  saveCell,
  saveCommercialInputs,
  saveCommercialRules,
  saveDefaultKpi,
  saveGridPrefs,
  saveOptionList,
  saveScore,
  saveStockRules,
  saveTeam,
  saveVideoKpi,
  saveWinRules,
  saveWindowDays,
  searchProducts,
  searchSpus,
  sendProductMessage,
  setAgeOverride,
  setChannelTeam,
  setGridImages,
  setPushStatus,
  setRndPage,
  skipTo,
  startProduction,
  startTest,
  submitForApproval,
  syncNow,
  syncVideosNow,
  syncYouTubeNow,
  unlinkPostProduct,
  unlinkSpuAction,
  updateCollection,
  updateOwnProfile,
  updateRndProduct,
  updateSession,
  updateUser
});
//# sourceMappingURL=mut-bundle.cjs.map
