import "server-only";
import { sb } from "@/lib/supabase/admin";
import { addGain, emptyTotals, gainInRange, shiftDay, type RangeTotals, type SnapAt } from "@/lib/eval/views-window";
import { VN_DAY_FMT } from "@/lib/vn-date";

const vnDay = (ms: number) => VN_DAY_FMT.format(new Date(ms));

export type CodedPost = {
  id: string; published_at: string; kind: string; product_codes: string[];
  views: number; viewers: number; reactions: number; clicks: number;
};

// Ảnh chụp mới nhất của từng bài tính đến `day` (RPC social.post_stats_at, migration 026). Chưa có migration → rỗng (rơi về cách "chỉ bài đăng trong kỳ").
export async function snapshotsAt(postIds: string[], day: string): Promise<Map<string, SnapAt>> {
  const out = new Map<string, SnapAt>();
  if (!postIds.length) return out;
  const chunks: string[][] = [];
  for (let i = 0; i < postIds.length; i += 800) chunks.push(postIds.slice(i, i + 800));
  // Mỗi lượt gọi có hạn 25 giây + thử lại 1 lần. Giả thuyết "kết nối treo" (lý do từng hạ xuống 6 lượt song song) đã bị bác:
  // 25/11/2026 đo được evaluate chết vì HTTP 504 ở giây 324 — tức CHẬM, không treo. Hạ song song chỉ làm chậm thêm nên đưa về 16.
  const call = async (ids: string[]) => {
    for (let a = 0; a < 2; a++) {
      try {
        const r = await sb.social().rpc("post_stats_at", { p_post_ids: ids, p_day: day }).abortSignal(AbortSignal.timeout(25_000));
        if (!r.error) return r;
      } catch { /* hết hạn / mất kết nối → thử lại */ }
    }
    return { data: null, error: { message: "post_stats_at: hết hạn" } };
  };
  const results: { data: unknown; error: unknown }[] = [];
  for (let i = 0; i < chunks.length; i += 16) results.push(...(await Promise.all(chunks.slice(i, i + 16).map(call))));
  for (const { data, error } of results) {
    if (error) continue;
    for (const r of (data ?? []) as { post_id: string; day: string; views: number; viewers: number; reactions: number; clicks: number }[]) {
      out.set(r.post_id, { day: r.day, views: Number(r.views), viewers: Number(r.viewers), reactions: Number(r.reactions), clicks: Number(r.clicks) });
    }
  }
  return out;
}

// Đường nhanh (migration 106): MỘT lệnh gọi trả ảnh chụp mới nhất ≤ day của MỌI bài có mã (~8.000 bài thực sự có ảnh chụp trong ~34.800 bài có mã),
// thay cho ~44 lệnh gọi post_stats_at mỗi mốc ngày. Cache theo (ngày) trong tiến trình vì cùng một lượt chấm hỏi nhiều lần cùng mốc.
const bulkCache = new Map<string, { at: number; map: Map<string, SnapAt> }>();
async function snapshotsAtAllCoded(day: string): Promise<Map<string, SnapAt> | null> {
  const hit = bulkCache.get(day);
  if (hit && Date.now() - hit.at < 120_000) return hit.map;
  // Thử 2 lần: lần đầu có thể trúng lúc bộ nhớ đệm database nguội → quá 8 giây; lần hai gần như chắc chắn nhanh. Chỉ khi cả hai đều hỏng
  // (hoặc chưa chạy migration 106 / 107) mới rơi về cách cũ — cách cũ ~44 lệnh gọi và từng treo tới hết 300 giây trên Vercel.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await sb.social().rpc("post_stats_at_coded", { p_day: day }).abortSignal(AbortSignal.timeout(30_000));
      if (r.error || !Array.isArray(r.data)) continue;
      const map = new Map<string, SnapAt>();
      for (const x of r.data as { post_id: string; day: string; views: number; viewers: number; reactions: number; clicks: number }[]) {
        map.set(x.post_id, { day: x.day, views: Number(x.views), viewers: Number(x.viewers), reactions: Number(x.reactions), clicks: Number(x.clicks) });
      }
      bulkCache.set(day, { at: Date.now(), map });
      return map;
    } catch { /* hết hạn / mất kết nối → thử lại */ }
  }
  return null;
}
async function snapshotsFor(postIds: string[], day: string): Promise<Map<string, SnapAt>> {
  if (!postIds.length) return new Map();
  const all = await snapshotsAtAllCoded(day);
  if (!all) return snapshotsAt(postIds, day);
  const out = new Map<string, SnapAt>();
  for (const id of postIds) { const v = all.get(id); if (v) out.set(id, v); }
  return out;
}

// Lượt xem (cùng người xem, tương tác) TRONG [from, to] theo từng mã SP — gồm cả video đăng từ trước kỳ nếu đã có ảnh chụp đủ gần.
// Bài đăng nhiều mã được tính cho từng mã. unknown = số bài cũ chưa đủ lịch sử (không tính vào số); approx = số bài phải xấp xỉ mốc cuối.
export async function codeViewsInRange(posts: CodedPost[], from: string, to: string): Promise<Map<string, RangeTotals>> {
  const today = vnDay(Date.now());
  const pubDay = new Map(posts.map((p) => [p.id, vnDay(Date.parse(p.published_at))]));
  const old = posts.filter((p) => pubDay.get(p.id)! < from).map((p) => p.id);
  const [endSnaps, baseSnaps] = await Promise.all([
    to < today ? snapshotsFor(posts.filter((p) => pubDay.get(p.id)! <= to).map((p) => p.id), to) : new Map<string, SnapAt>(),
    old.length ? snapshotsFor(old, shiftDay(from, -1)) : new Map<string, SnapAt>(),
  ]);

  const out = new Map<string, RangeTotals>();
  for (const p of posts) {
    const d = pubDay.get(p.id)!;
    if (d > to) continue;
    const g = gainInRange({
      pubDay: d, from, to, today,
      cur: { views: Number(p.views), viewers: Number(p.viewers), reactions: Number(p.reactions), clicks: Number(p.clicks) },
      end: endSnaps.get(p.id), base: baseSnaps.get(p.id),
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
