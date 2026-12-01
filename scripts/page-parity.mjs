#!/usr/bin/env node
/**
 * Phase 6 DoD: so JSON localSpu/Kpi/TeamPage (bundle) ↔ GET /api/{spu|kpi|team}.
 * Cần Nest :3001 và env Supabase (cùng file Next).
 *
 *   pnpm run spu:parity
 *   pnpm run kpi:parity
 *   pnpm run team:parity
 */
import { createClient } from "@supabase/supabase-js";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleName = process.argv[2];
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
};

const spec = SPECS[moduleName];
if (!spec) {
  console.error("Dùng: node scripts/page-parity.mjs spu|kpi|team");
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

function stableJson(value) {
  return JSON.stringify(value, (_, v) => {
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

function brief(payload) {
  const r = payload?.result;
  return {
    source: r?.source,
    refreshedAt: r?.refreshedAt ?? null,
    total: r?.total,
    rows: Array.isArray(r?.rows) ? r.rows.length : undefined,
    tab: payload?.tab,
    winMeta: payload?.winMeta,
  };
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

let failed = 0;
let compared = 0;
let warmed = false;
for (const row of picked) {
  const user = toUser(row);
  const label = `${user.role} <${user.email}>`;
  const allowed = spec.allow.includes(user.role);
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
      let remote = await nestGet(token, path);
      if (remote.status !== 200) {
        console.error(`FAIL ${label} ${name} GET ${path}`, remote.status, remote.body?.message ?? remote.body);
        failed += 1;
        continue;
      }
      let local = wire(await localPage(user, query));
      compared += 1;
      if (stableJson(local) !== stableJson(remote.body)) {
        // ponytail: first hit after idle can fall back sql→legacy; retry once
        remote = await nestGet(token, path);
        local = wire(await localPage(user, query));
        if (remote.status !== 200 || stableJson(local) !== stableJson(remote.body)) {
          console.error(`FAIL ${label} ${name} JSON lệch`, JSON.stringify({ local: brief(local), nest: brief(remote.body) }));
          failed += 1;
          continue;
        }
      }
      console.log(`OK ${label}  ${name}`);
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
