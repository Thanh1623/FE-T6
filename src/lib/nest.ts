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
