#!/usr/bin/env node
/**
 * Phase 5 DoD: so JSON myQueue (bundle) ↔ GET /api/tasks (Nest) với user thật.
 * Cần Nest :3001 và env Supabase (cùng file Next).
 *
 *   node --env-file=.env scripts/tasks-parity.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { myQueue } = require(path.join(here, "../packages/ncptsp-core/dist/tasks-bundle.cjs"));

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
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)));
    }
    return v;
  });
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

function queueTotal(groups) {
  return groups.reduce((n, g) => n + (g.passive ? 0 : g.items.length), 0);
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

const wanted = ["admin", "media", "rnd", "design3d"];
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
for (const row of picked) {
  const user = toUser(row);
  const label = `${user.role} <${user.email}>`;
  try {
    const token = await accessToken(admin, user.email);
    const me = await nestGet(token, "/me");
    if (me.status !== 200 || me.body?.id !== user.id) {
      console.error(`FAIL ${label} GET /me`, me.status, me.body?.id ?? me.body);
      failed += 1;
      continue;
    }
    const remote = await nestGet(token, "/tasks");
    if (remote.status !== 200) {
      console.error(`FAIL ${label} GET /tasks`, remote.status, remote.body);
      failed += 1;
      continue;
    }
    const groups = await myQueue(user);
    const local = { groups, total: queueTotal(groups) };
    const ok = stableJson(local) === stableJson(remote.body);
    if (!ok) {
      console.error(`FAIL ${label} JSON lệch  local.total=${local.total} nest.total=${remote.body?.total}`);
      failed += 1;
      continue;
    }
    console.log(`OK ${label}  groups=${local.groups.length} total=${local.total}`);
  } catch (e) {
    console.error(`FAIL ${label}`, e instanceof Error ? e.message : e);
    failed += 1;
  }
}

if (failed) {
  console.error(`tasks-parity: ${failed}/${picked.length} lệch`);
  process.exit(1);
}
console.log(`tasks-parity: ${picked.length} user khớp Nest ${nestBase}`);
