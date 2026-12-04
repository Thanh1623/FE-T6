import "server-only";
import { sb } from "@/lib/supabase/admin";
import type { First3d } from "@/lib/video-win";

// Số liệu N ngày đầu kể từ ngày đăng của từng video (sales.video_first_days, migration 063). Chưa chạy migration → trả rỗng (nơi gọi tự dùng số hiện tại).
async function loadFirstDaysLocal(uniq: string[], days: number): Promise<Map<string, First3d>> {
  const out = new Map<string, First3d>();
  const parts: string[][] = [];
  for (let i = 0; i < uniq.length; i += 2500) parts.push(uniq.slice(i, i + 2500));
  for (let i = 0; i < parts.length; i += 4) {
    const res = await Promise.all(parts.slice(i, i + 4).map((c) => sb.sales().rpc("video_first_days", { p: { ids: c, days } })));
    for (const { data, error } of res) {
      if (error || !Array.isArray(data)) continue;
      for (const r of data as { id: string; views: number; viewers: number; exact: boolean; unknown?: boolean }[]) out.set(String(r.id), { views: Number(r.views) || 0, viewers: Number(r.viewers) || 0, exact: !!r.exact, unknown: !!r.unknown });
    }
  }
  return out;
}

export async function loadFirstDays(ids: string[], days: number): Promise<Map<string, First3d>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Map();
  const { nestThin, nestPost } = await import("@/lib/nest");
  if (nestThin()) {
    const rec = await nestPost<Record<string, First3d>>("/spu/video-first-days", { ids: uniq, days });
    return new Map(Object.entries(rec ?? {}));
  }
  return loadFirstDaysLocal(uniq, days);
}
