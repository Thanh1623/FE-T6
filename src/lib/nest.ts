import "server-only";
import { supabaseAuth } from "@/lib/supabase/server";

/** Next RSC → Nest. Flag `USE_NEST_<MODULE>=1` (TASKS, SPU, …). Off by default. */
export function nestApiUrl(): string | null {
  const raw = process.env.NEST_API_URL?.replace(/\/$/, "");
  return raw || null;
}

export function nestModuleEnabled(module: string): boolean {
  return process.env[`USE_NEST_${module}`] === "1" && !!nestApiUrl();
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

export async function nestGet<T>(path: string): Promise<T> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const { data } = await (await supabaseAuth()).auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Chưa đăng nhập");
  const res = await fetch(`${base}/api${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 404) {
    const { notFound } = await import("next/navigation");
    notFound();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Nest ${res.status}`);
  }
  return res.json() as Promise<T>;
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
