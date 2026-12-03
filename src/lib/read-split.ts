// Chia nhỏ việc đọc theo khoảng thời gian để mỗi lệnh xong dưới hạn 8 giây của kết nối. Tách riêng để kiểm thử độc lập (scripts/test-load.mts).
import { isTimeout } from "./paging.ts";

const DAY = 86_400_000;

// Hàm SQL chưa có (chưa chạy migration) — CHỈ trường hợp này mới được chuyển sang cách đọc cũ; quá giờ / lỗi khác phải ném ra,
// vì cách đọc cũ nặng hơn nhiều: gọi nó đúng lúc database đang bận làm bận thêm.
export const isMissingFunction = (e: unknown) => {
  const x = e as { code?: string; message?: string } | null | undefined;
  return !!x && (x.code === "42883" || x.code === "PGRST202" || /could not find the function/i.test(x.message ?? ""));
};

// Các tháng (ngày đầu tháng "YYYY-MM-DD") → khoảng [đầu tháng, đầu tháng sau) để dựng lại bảng đơn QLHH (migration 112); bỏ trùng, sắp tăng dần
export function monthRanges(months: string[]): [string, string][] {
  return [...new Set(months.map((m) => m.slice(0, 7) + "-01"))].sort().map((m) => {
    const d = new Date(`${m}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1);
    return [m, d.toISOString().slice(0, 10)] as [string, string];
  });
}

// Khoảng [from, to) (mốc mili giây) cắt thành các đoạn dài tối đa maxDays ngày, liền nhau, không chồng
export function spans(from: number, to: number, maxDays: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = from; a < to; a += maxDays * DAY) out.push([a, Math.min(to, a + maxDays * DAY)]);
  return out;
}

// Chạy run(from, to); bị cắt vì quá giờ thì chia đôi khoảng và đọc lần lượt từng nửa (nhẹ hơn), tối đa `depth` tầng, không chia dưới 1 ngày
export async function splitOnTimeout<T>(from: number, to: number, depth: number, run: (from: number, to: number) => Promise<T[]>): Promise<T[]> {
  try { return await run(from, to); }
  catch (e) {
    if (depth <= 0 || !isTimeout(e) || to - from <= DAY) throw e;
    const mid = from + Math.floor((to - from) / 2);
    const a = await splitOnTimeout(from, mid, depth - 1, run);
    return a.concat(await splitOnTimeout(mid, to, depth - 1, run));
  }
}
