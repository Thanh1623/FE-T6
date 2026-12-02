#!/usr/bin/env node
/**
 * Phase 6–7 DoD: so JSON loader (bundle) ↔ GET /api/...
 * Cần Nest :3001 và env Supabase (cùng file Next).
 *
 *   pnpm run spu:parity | kpi:parity | team:parity
 *   pnpm run qlhn:parity | phase7:parity
 */
import { createClient } from "@supabase/supabase-js";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleName = process.argv[2];
const anyAuth = () => true;
const SPECS = {
  spu: {
    bundle: "spu-bundle.cjs",
    exportName: "localSpuPage",
    path: "/spu",
    allow: ["admin", "rnd", "media"],
    cases: [
      ["mặc định", {}],
      ["sort sold asc", { sort: "sold", dir: "asc" }],
      ["status hot", { status: "hot" }],
      ["7 ngày", { range: "7" }],
    ],
  },
  kpi: {
    bundle: "kpi-bundle.cjs",
    exportName: "localKpiPage",
    path: "/kpi",
    allow: ["admin", "rnd"],
    cases: [
      ["data", {}],
      ["win", { tab: "win" }],
      ["classify", { tab: "classify" }],
      ["log", { tab: "log" }],
    ],
  },
  team: {
    bundle: "team-bundle.cjs",
    exportName: "localTeamPage",
    path: "/team",
    allow: ["admin", "rnd"],
    cases: [
      ["mặc định", {}],
      ["members", { tab: "members" }],
    ],
  },
  qlhn: {
    bundle: "qlhn-bundle.cjs",
    exportName: "localQlhnPage",
    path: "/qlhn",
    allow: (u) => u.role === "admin" || !!(u.is_team_lead && u.team_id),
    cases: [
      ["tháng này", {}],
      ["loại vốn", { loai: "1" }],
    ],
  },
  "rnd-stats": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndStatsPage",
    path: "/rnd/stats",
    allow: ["admin", "rnd"],
    cases: [["mặc định", {}]],
  },
  "rnd-test-codes": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndTestCodesPage",
    path: "/rnd/test-codes",
    allow: ["admin", "rnd", "media"],
    cases: [["mặc định", {}]],
  },
  "rnd-settings": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndSettingsPage",
    path: "/rnd/settings",
    allow: ["admin", "rnd"],
    cases: [["mặc định", {}]],
  },
  "rnd-new": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndNewPage",
    path: "/rnd/new",
    allow: ["admin", "rnd"],
    cases: [["mặc định", {}]],
  },
  "rnd-library": {
    bundle: "rnd-library-bundle.cjs",
    exportName: "localRndLibraryPage",
    path: "/rnd-library",
    allow: ["admin", "rnd", "media"],
    cases: [["mặc định", {}]],
  },
  "sample-push": {
    bundle: "sample-push-bundle.cjs",
    exportName: "localSamplePushPage",
    path: "/sample-push",
    allow: anyAuth,
    cases: [
      ["pending", {}],
      ["done", { tab: "done" }],
    ],
  },
  "sample-push-overview": {
    bundle: "sample-push-bundle.cjs",
    exportName: "localSamplePushOverviewPage",
    path: "/sample-push/overview",
    allow: ["admin"],
    cases: [
      ["mặc định", {}],
      ["chưa lên", { ch: "none" }],
    ],
  },
  "rnd-dashboard": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndDashboardPage",
    path: "/rnd/dashboard",
    allow: anyAuth,
    cases: [
      ["overview", {}],
      ["test", { view: "test" }],
    ],
  },
  "rnd-milestone": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndMilestonePage",
    path: "/rnd/milestone",
    allow: anyAuth,
    cases: [["p0", { stage: "p0" }]],
  },
  "rnd-kanban": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndKanbanPage",
    path: "/rnd/kanban",
    allow: ["admin", "rnd", "design3d"],
    cases: [
      ["board", {}],
      ["killed", { view: "killed" }],
    ],
  },
  "rnd-workspace": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndWorkspacePage",
    path: "/rnd/workspace",
    allow: anyAuth,
    cases: [["collection", { keys: "collection" }]],
  },
  "rnd-detail": {
    bundle: "rnd-bundle.cjs",
    exportName: "localRndDetailPage",
    path: "/rnd/detail",
    allow: anyAuth,
    cases: [["không có", { id: "00000000-0000-4000-8000-000000000000" }]],
  },
  posts: {
    bundle: "extra-pages-bundle.cjs",
    exportName: "localPostsPage",
    path: "/posts",
    allow: anyAuth,
    cases: [["mặc định", {}]],
  },
  users: {
    bundle: "extra-pages-bundle.cjs",
    exportName: "localUsersPage",
    path: "/users",
    allow: ["admin"],
    cases: [["mặc định", {}]],
  },
  account: {
    bundle: "extra-pages-bundle.cjs",
    exportName: "localAccountPage",
    path: "/account",
    allow: anyAuth,
    cases: [["mặc định", {}]],
  },
  shell: {
    bundle: "extra-pages-bundle.cjs",
    exportName: "localShellPage",
    path: "/shell",
    allow: anyAuth,
    cases: [["mặc định", {}]],
  },
};

const spec = SPECS[moduleName];
if (!spec) {
  console.error("Dùng: node scripts/page-parity.mjs " + Object.keys(SPECS).join("|"));
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const bundle = require(path.join(here, "../packages/ncptsp-core/dist", spec.bundle));
const localPage = bundle[spec.exportName];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
const nestBase = (process.env.NEST_API_URL ?? "http://localhost:3001").replace(/\/$/, "");

if (!url || !anon || !secret) {
  console.error("Thiếu NEXT_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY / SUPABASE_SECRET_KEY");
  process.exit(1);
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

/** HTTP JSON drops undefined / converts Date — compare on that shape. */
function wire(value) {
  return JSON.parse(JSON.stringify(value, (_, v) => (v instanceof Set ? [...v].sort() : v)));
}

function firstDiff(a, b, p = "$") {
  if (a === b) return null;
  if (typeof a !== typeof b) return `${p} type ${typeof a} vs ${typeof b}`;
  if (a && b && typeof a === "object") {
    const ka = Object.keys(a), kb = Object.keys(b);
    for (const k of ka) {
      if (!(k in b)) return `${p}.${k} thiếu bên Nest`;
      const d = firstDiff(a[k], b[k], `${p}.${k}`);
      if (d) return d;
    }
    for (const k of kb) if (!(k in a)) return `${p}.${k} thừa bên Nest`;
    return null;
  }
  return `${p} ${JSON.stringify(a).slice(0, 100)} vs ${JSON.stringify(b).slice(0, 100)}`;
}

function errText(e) {
  if (!e) return "";
  if (typeof e === "string") return e;
  if (e instanceof Error) return e.message;
  if (typeof e === "object") {
    const o = e;
    return `${o.code ?? ""} ${o.message ?? JSON.stringify(e)}`.trim();
  }
  return String(e);
}

function isTimeout(e) {
  return /57014|statement timeout|canceling statement/i.test(errText(e));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function brief(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const r = payload.result;
  return {
    keys: Object.keys(payload).slice(0, 24),
    empty: payload.empty,
    missing: payload.missing,
    view: payload.view,
    tab: payload.tab,
    source: r?.source,
    total: r?.total ?? payload.total,
    winMeta: payload.winMeta,
  };
}

function isAllowed(user) {
  const a = spec.allow;
  if (typeof a === "function") return a(user);
  return a.includes(user.role);
}

function toUser(p) {
  return {
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: p.role === "saobien" ? "rnd" : p.role,
    team_id: p.team_id ?? null,
    is_team_lead: !!p.is_team_lead,
    team2_id: p.team2_id ?? null,
  };
}

function nestPath(query) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v) p.set(k, v);
  }
  const s = p.toString();
  return s ? `${spec.path}?${s}` : spec.path;
}

async function accessToken(admin, email) {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) throw new Error("generateLink không trả hashed_token");
  const anonClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: session, error: e2 } = await anonClient.auth.verifyOtp({ type: "email", token_hash: tokenHash });
  if (e2) throw e2;
  const token = session.session?.access_token;
  if (!token) throw new Error("verifyOtp không trả access_token");
  return token;
}

async function nestGet(token, path) {
  const res = await fetch(`${nestBase}/api${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

const admin = createClient(url, secret, { auth: { persistSession: false } });
const { data: profiles, error } = await admin.schema("core").from("profiles").select("*").eq("is_active", true);
if (error) {
  console.error(error.message);
  process.exit(1);
}

const wanted = ["admin", "rnd", "media"];
const picked = [];
for (const role of wanted) {
  const row = (profiles ?? []).find((p) => p.role === role || (role === "rnd" && p.role === "saobien"));
  if (row && !picked.some((p) => p.id === row.id)) picked.push(row);
}
if (picked.length < 2) {
  console.error("Cần ≥ 2 user active khác vai trò trong core.profiles");
  process.exit(1);
}

if (moduleName === "rnd-detail") {
  const { data: prod } = await admin.schema("rnd").from("products").select("id").limit(1).maybeSingle();
  spec.cases = prod?.id
    ? [["một mẫu", { id: prod.id }], ["không có", { id: "00000000-0000-4000-8000-000000000000" }]]
    : [["không có", { id: "00000000-0000-4000-8000-000000000000" }]];
}

let failed = 0;
let compared = 0;
let warmed = false;
for (const row of picked) {
  const user = toUser(row);
  const label = `${user.role} <${user.email}>`;
  const allowed = isAllowed(user);
  try {
    const token = await accessToken(admin, user.email);
    const me = await nestGet(token, "/me");
    if (me.status !== 200 || me.body?.id !== user.id) {
      console.error(`FAIL ${label} GET /me`, me.status, me.body?.id ?? me.body);
      failed += 1;
      continue;
    }
    if (!warmed && allowed) {
      await nestGet(token, spec.path);
      warmed = true;
    }
    if (!allowed) {
      const remote = await nestGet(token, spec.path);
      if (remote.status !== 403) {
        console.error(`FAIL ${label} kỳ vọng 403 ${spec.path}`, remote.status);
        failed += 1;
      } else {
        console.log(`OK ${label}  403 ${spec.path}`);
      }
      continue;
    }
    for (const [name, query] of spec.cases) {
      const path = nestPath(query);
      const tries = 3;
      let done = false;
      for (let i = 0; i < tries && !done; i++) {
        try {
          const remote = await nestGet(token, path);
          const local = wire(await localPage(user, query));
          if (remote.status === 404 && local?.notFound === true) {
            compared += 1;
            console.log(`OK ${label}  ${name} 404`);
            done = true;
            break;
          }
          const nestTimeout = remote.status >= 500 && isTimeout(JSON.stringify(remote.body ?? ""));
          if (nestTimeout && i < tries - 1) {
            console.warn(`retry ${label} ${name} Nest timeout`);
            await sleep(2000 * (i + 1));
            continue;
          }
          if (remote.status !== 200) {
            console.error(`FAIL ${label} ${name} GET ${path}`, remote.status, remote.body?.message ?? remote.body);
            failed += 1;
            done = true;
            break;
          }
          if (stableJson(local) === stableJson(remote.body)) {
            compared += 1;
            console.log(`OK ${label}  ${name}`);
            done = true;
            break;
          }
          if (i < tries - 1) {
            let hint = "";
            try {
              hint = firstDiff(JSON.parse(stableJson(local)), JSON.parse(stableJson(remote.body))) ?? "";
            } catch { /* ignore */ }
            console.warn(`retry ${label} ${name} JSON lệch ${hint}`);
            await sleep(1500);
            continue;
          }
          let hint = "";
          try {
            hint = firstDiff(JSON.parse(stableJson(local)), JSON.parse(stableJson(remote.body))) ?? "";
          } catch { /* ignore */ }
          console.error(`FAIL ${label} ${name} JSON lệch`, hint, JSON.stringify({ local: brief(local), nest: brief(remote.body) }));
          failed += 1;
          done = true;
        } catch (e) {
          if (isTimeout(e) && i < tries - 1) {
            console.warn(`retry ${label} ${name} timeout`);
            await sleep(2000 * (i + 1));
            continue;
          }
          console.error(`FAIL ${label} ${name}`, errText(e));
          failed += 1;
          done = true;
        }
      }
    }
  } catch (e) {
    console.error(`FAIL ${label}`, e instanceof Error ? e.message : e);
    failed += 1;
  }
}

if (failed) {
  console.error(`${moduleName}-parity: ${failed} lệch`);
  process.exit(1);
}
if (compared < 2) {
  console.error(`${moduleName}-parity: cần ≥ 2 ca JSON khớp, được ${compared}`);
  process.exit(1);
}
console.log(`${moduleName}-parity: ${compared} ca khớp Nest ${nestBase}`);
