import "server-only";
import { sb } from "@/lib/supabase/admin";
import { isTimeout, withRetry } from "@/lib/paging";

// Số liệu bài đăng theo mã mẫu do DATABASE tính (hàm social.rnd_code_stats, migration 057) — thay cho việc kéo hàng chục nghìn bài về cộng trong code.
// Mỗi phần tử: id (khoá kết quả), codes (các mã — bài gắn BẤT KỲ mã nào, tính 1 lần), from / to (YYYY-MM-DD giờ VN, null = không giới hạn).
// Trả null CHỈ khi hàm chưa tồn tại (chưa chạy migration 057) → nơi gọi quay về cách tính cũ. Mọi lỗi khác được NÉM RA (và ghi console.error),
// không còn nuốt thành null: trước đây một lỗi quá hạn bị đổi thành "dùng cách tính cũ" rồi âm thầm trả số 0 / số nhỏ hơn thực tế.
export type CodeStat = { first: string | null; posts: number; videos: number; views: number; viewers: number; reactions: number; comments: number; shares: number; clicks: number; topUrl: string | null };
export type CodeStatItem = { id: string; codes: string[]; from?: string | null; to?: string | null };

// Gọi hàm cho TOÀN BỘ mã trong một lượt thì vượt giới hạn ~8 giây của kết nối API (đo 25/11/2026: ~1.280 mã → "statement timeout").
// Chi phí tăng theo SỐ BÀI của từng mã (mã nhiều nhất 1.385 bài), không theo số mã, và phần lớn là đọc đĩa nên dao động theo độ bận của DB
// (20 mã nặng nhất: 1,58 giây lúc cache lạnh; 40 mã nặng nhất: 0,33 giây lúc cache nóng). Vì vậy: chia lô nhỏ, và lô nào quá hạn thì CHIA ĐÔI thử lại.
const BATCH = 30;
const PARALLEL = 3;

type Payload = { id: string; codes: string; d_from: string | null; d_to: string | null };
type Row = Record<string, unknown>;

class MissingFunction extends Error {}
const isMissing = (e: unknown) => {
  const x = e as { code?: string; message?: string } | null;
  return x?.code === "42883" || x?.code === "PGRST202" || /could not find the function/i.test(x?.message ?? "");
};
const msg = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e));

async function runBatch(batch: Payload[]): Promise<Row[]> {
  const call = () => sb.social().rpc("rnd_code_stats", { p_items: batch });
  // Còn 1 mã mà vẫn quá hạn = DB đang bận thật → thử lại có nghỉ (tối đa 3 lần); còn nhiều mã → chia đôi bên dưới
  const res = batch.length === 1 ? await withRetry<Row>(call) : await call();
  if (!res.error) return (res.data ?? []) as Row[];
  if (isMissing(res.error)) throw new MissingFunction();
  if (batch.length > 1 && isTimeout(res.error)) {
    console.warn(`[rnd_code_stats] lô ${batch.length} mã quá hạn (đầu lô ${batch[0].id}) — chia đôi thử lại`);
    const mid = batch.length >> 1;
    const [a, b] = await Promise.all([runBatch(batch.slice(0, mid)), runBatch(batch.slice(mid))]);
    return [...a, ...b];
  }
  console.error(`[rnd_code_stats] lỗi ở lô ${batch.length} mã (đầu lô ${batch[0].id}): ${msg(res.error)}`);
  throw new Error(`rnd_code_stats: ${msg(res.error)} (lô ${batch.length} mã, đầu lô ${batch[0].id})`);
}

export async function rndCodeStats(items: CodeStatItem[]): Promise<Map<string, CodeStat> | null> {
  if (!items.length) return new Map();
  const payload: Payload[] = items.map((i) => ({ id: i.id, codes: [...new Set(i.codes.map((c) => c.toUpperCase()))].join(","), d_from: i.from ?? null, d_to: i.to ?? null }));
  const batches: Payload[][] = [];
  for (let i = 0; i < payload.length; i += BATCH) batches.push(payload.slice(i, i + BATCH));

  const rows: Row[] = [];
  try {
    for (let i = 0; i < batches.length; i += PARALLEL) {
      for (const part of await Promise.all(batches.slice(i, i + PARALLEL).map(runBatch))) rows.push(...part);
    }
  } catch (e) {
    if (e instanceof MissingFunction) return null;
    throw e;
  }

  const out = new Map<string, CodeStat>();
  for (const r of rows) {
    out.set(String(r.id), {
      first: (r.first_day as string | null) ?? null, posts: Number(r.posts ?? 0), videos: Number(r.videos ?? 0), views: Number(r.views ?? 0), viewers: Number(r.viewers ?? 0),
      reactions: Number(r.reactions ?? 0), comments: Number(r.comments ?? 0), shares: Number(r.shares ?? 0), clicks: Number(r.clicks ?? 0), topUrl: (r.top_url as string | null) ?? null,
    });
  }
  return out;
}
