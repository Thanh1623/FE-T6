import "server-only";
import { supabaseAuth } from "@/lib/supabase/server";
import { nestAllFromEnv, thinPageParity, type ThinParity } from "@/lib/nest-thin";

/** Next RSC → Nest. Flag `USE_NEST_<MODULE>=1` (TASKS, SPU, …). Off by default. */
export function nestApiUrl(): string | null {
  if (process.env.NCPTSP_WORKER === "1") return null;
  const raw = process.env.NEST_API_URL?.replace(/\/$/, "");
  return raw || null;
}

export function nestAllEnabled(): boolean {
  return nestAllFromEnv(process.env.USE_NEST_ALL, nestApiUrl());
}

/** Phase 9: Next is a cookie shell — no local DB fallback on the request path. */
export function nestThin(): boolean {
  return nestAllEnabled();
}

export function nestModuleEnabled(module: string): boolean {
  return nestAllEnabled() || (process.env[`USE_NEST_${module}`] === "1" && !!nestApiUrl());
}

/** Mutation modules: `USE_NEST_MUT=1` or `USE_NEST_MUT_<MODULE>=1` or `USE_NEST_ALL=1`. */
export function nestMutEnabled(module: string): boolean {
  return nestAllEnabled()
    || (process.env.USE_NEST_MUT === "1" && !!nestApiUrl())
    || nestModuleEnabled(`MUT_${module}`);
}

export const nestTasksEnabled = () => nestModuleEnabled("TASKS");
export const nestSpuEnabled = () => nestModuleEnabled("SPU");
export const nestKpiEnabled = () => nestModuleEnabled("KPI");
export const nestTeamEnabled = () => nestModuleEnabled("TEAM");
export const nestQlhnEnabled = () => nestModuleEnabled("QLHN");
export const nestRndStatsEnabled = () => nestModuleEnabled("RND_STATS");
export const nestRndTestCodesEnabled = () => nestModuleEnabled("RND_TEST_CODES");
export const nestRndSettingsEnabled = () => nestModuleEnabled("RND_SETTINGS");
export const nestRndLibraryEnabled = () => nestModuleEnabled("RND_LIBRARY");
export const nestSamplePushEnabled = () => nestModuleEnabled("SAMPLE_PUSH");
export const nestSamplePushOverviewEnabled = () => nestModuleEnabled("SAMPLE_PUSH_OVERVIEW");
export const nestRndWorkspaceEnabled = () => nestModuleEnabled("RND_WORKSPACE");
export const nestRndDashboardEnabled = () => nestModuleEnabled("RND_DASHBOARD");
export const nestRndMilestoneEnabled = () => nestModuleEnabled("RND_MILESTONE");
export const nestRndKanbanEnabled = () => nestModuleEnabled("RND_KANBAN");
export const nestRndDetailEnabled = () => nestModuleEnabled("RND_DETAIL");
export const nestRndNewEnabled = () => nestModuleEnabled("RND_NEW");
export const nestMeEnabled = () => nestModuleEnabled("ME");
export const nestShellEnabled = () => nestModuleEnabled("SHELL");
export const nestPostsEnabled = () => nestModuleEnabled("POSTS");
export const nestUsersEnabled = () => nestModuleEnabled("USERS");
export const nestAccountEnabled = () => nestModuleEnabled("ACCOUNT");
export const nestRndSourceEnabled = () => nestModuleEnabled("RND_SOURCE");
export const nestRndTabsEnabled = () => nestModuleEnabled("RND_TABS") || nestRndWorkspaceEnabled();
export const nestSetupEnabled = () => nestModuleEnabled("SETUP");
export const nestTiktokEnabled = () => nestModuleEnabled("TIKTOK");
export const nestRegisterEnabled = () => nestModuleEnabled("REGISTER");

export function asQuery(sp: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

export function nestQueryPath(path: string, query: Record<string, string>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (k === "check" || v === "") continue;
    p.set(k, v);
  }
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}

async function nestToken(): Promise<string> {
  const { data } = await (await supabaseAuth()).auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Chưa đăng nhập");
  return token;
}

function nestErrorMessage(status: number, body: string): string {
  try {
    const json = JSON.parse(body) as { message?: unknown };
    if (typeof json.message === "string") return json.message;
    if (Array.isArray(json.message)) return json.message.map(String).join("; ");
  } catch { /* not json */ }
  return body || `Nest ${status}`;
}

function nestTransportRetry(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  const cause = e && typeof e === "object" && "cause" in e ? (e as { cause?: { code?: string; message?: string } }).cause : undefined;
  return msg === "fetch failed"
    || cause?.code === "UND_ERR_SOCKET"
    || /ECONNREFUSED|ECONNRESET|other side closed|socket hang up/i.test(cause?.message ?? msg);
}

async function nestFetch(url: string, init?: RequestInit): Promise<Response> {
  let last: unknown;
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
    last instanceof Error && nestTransportRetry(last)
      ? "Không kết nối được Nest API (localhost:3001). Chạy `pnpm start:dev` trong BE_T6."
      : last instanceof Error ? last.message : "Lỗi gọi Nest API",
  );
}

export async function nestGet<T>(path: string, token?: string): Promise<T> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    headers: { Authorization: `Bearer ${token ?? await nestToken()}` },
  });
  if (res.status === 404) {
    const { notFound } = await import("next/navigation");
    notFound();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json() as Promise<T>;
}

export async function nestPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token ?? await nestToken()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json() as Promise<T>;
}

export async function nestPublicGet<T>(path: string): Promise<T> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json() as Promise<T>;
}

export async function nestPublicPost<T>(path: string, body: unknown): Promise<T> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const res = await nestFetch(`${base}/api${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(nestErrorMessage(res.status, text));
  }
  return res.json() as Promise<T>;
}

async function encodeFile(file: File) {
  const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  return { $file: { name: file.name, type: file.type, b64 } };
}

export async function encodeMutArgs(args: unknown[]): Promise<unknown[]> {
  return Promise.all(args.map(async (arg) => {
    if (typeof File !== "undefined" && arg instanceof File) return encodeFile(arg);
    if (typeof FormData !== "undefined" && arg instanceof FormData) {
      const form: Record<string, unknown> = {};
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

function unwrapMutResult<T>(result: { $redirect?: string; $ok?: boolean } & T): T {
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    throw Object.assign(new Error("NEST_REDIRECT"), { $redirect: result.$redirect });
  }
  if (result && typeof result === "object" && "$ok" in result && Object.keys(result).length === 1) {
    return undefined as T;
  }
  return result;
}

export async function nestOrLocal<T>(
  enabled: boolean,
  path: string,
  local: () => Promise<T>,
): Promise<T> {
  if (enabled) return nestGet<T>(path);
  if (nestThin()) throw new Error("USE_NEST_ALL: không fallback local");
  return local();
}

export async function nestOrLocalPublic<T>(
  enabled: boolean,
  path: string,
  local: () => Promise<T>,
): Promise<T> {
  if (enabled) return nestPublicGet<T>(path);
  if (nestThin()) throw new Error("USE_NEST_ALL: không fallback local");
  return local();
}

export type PageParity = ThinParity;

/** `?check=2` compares Nest ↔ local. Thin runtime skips local (service-role is gone). */
export async function pageParity<T>(
  check: string | undefined,
  enabled: boolean,
  path: string,
  data: T,
  local: () => Promise<T>,
): Promise<PageParity | null> {
  const skipped = thinPageParity(check, nestThin());
  if (skipped !== undefined) return skipped;
  if (enabled) {
    try {
      return { ok: stableJson(await local()) === stableJson(data), via: "nest-flag" };
    } catch (e) {
      return { ok: false, via: "nest-flag", error: e instanceof Error ? e.message : String(e) };
    }
  }
  return comparePage(path, data, "local");
}

export async function viaNest<T>(module: string, op: string, args: unknown[], local: () => Promise<T>): Promise<T> {
  if (!nestMutEnabled(module)) {
    if (nestThin()) throw new Error("USE_NEST_ALL: không fallback mutation local");
    return local();
  }
  const result = await nestPost<{ $redirect?: string; $ok?: boolean } & T>(`/mut/${module}/${op}`, { args: await encodeMutArgs(args) });
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    const { redirect } = await import("next/navigation");
    redirect(result.$redirect);
  }
  return unwrapMutResult(result);
}

export async function viaNestPublic<T>(op: string, args: unknown[], local: () => Promise<T>): Promise<T> {
  if (!nestRegisterEnabled()) {
    if (nestThin()) throw new Error("USE_NEST_ALL: không fallback register local");
    return local();
  }
  const result = await nestPublicPost<{ $redirect?: string; $ok?: boolean } & T>("/register", { args: await encodeMutArgs(args) });
  if (result && typeof result === "object" && "$redirect" in result && typeof result.$redirect === "string") {
    const { redirect } = await import("next/navigation");
    redirect(result.$redirect);
  }
  return unwrapMutResult(result);
}

/** Drop signed-URL tokens + workspace `at` so Nest ↔ Next JSON can match. */
export function parityScrub(value: unknown): unknown {
  if (typeof value === "string") {
    if (/token=|X-Amz-|\/object\/sign\//.test(value)) return "[signed]";
    if (/\/authenticated\/s--/.test(value)) return value.replace(/s--[A-Za-z0-9_-]+--/g, "s--[signed]--");
    return value;
  }
  if (Array.isArray(value)) return value.map(parityScrub);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "at" && typeof v === "number") continue;
      out[k] = parityScrub(v);
    }
    return out;
  }
  return value;
}

/** Stable JSON for Nest ↔ Next page-payload parity. */
export function stableJson(value: unknown): string {
  return JSON.stringify(parityScrub(value), (_, v: unknown) => {
    if (v instanceof Set) return [...v].sort();
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)));
    }
    return v;
  });
}

export async function comparePage<T>(path: string, local: T, via: string) {
  if (!nestApiUrl()) {
    return { ok: false as const, via, error: "Thiếu NEST_API_URL" };
  }
  try {
    const remote = await nestGet<T>(path);
    return { ok: stableJson(local) === stableJson(remote), via };
  } catch (e) {
    return { ok: false as const, via, error: e instanceof Error ? e.message : String(e) };
  }
}
