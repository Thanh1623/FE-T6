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
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Nest ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/** Stable JSON for Nest ↔ Next page-payload parity. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) => {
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
