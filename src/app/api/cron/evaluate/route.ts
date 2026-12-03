import { NextResponse } from "next/server";
import { isAuthorized } from "@/lib/sync/auth";
import { syncEvaluate } from "@/lib/sync";

export const maxDuration = 300;

// GET /api/cron/evaluate          → chấm điểm tự động (evaluate), xong thì gọi một lượt RIÊNG chạy metrics (kéo số liệu mẫu R&D)
// GET /api/cron/evaluate?wait=1   → cả hai bước trong MỘT lượt gọi, trả kết quả đầy đủ (để thử tay)
// ?ifstale=1: bỏ qua nếu vừa chấm trong 45 phút
// ?step=evaluate|metrics: chạy riêng một bước
// Tách khỏi /api/cron/sync vì tốn ~3 phút — gọi bởi .github/workflows/evaluate.yml và lô đồng bộ cuối.
//
// CHẠY TRONG CHÍNH YÊU CẦU (không dùng after()): 25/11/2026 đo trên Vercel — đường trả 202 rồi chạy nền (after) bị cắt giữa chừng ở mốc "views1" cả 3 lần thử
// (trong khi CÙNG code chạy xong trên máy tôi), còn đường chạy trong yêu cầu thì xong 107 giây. Người gọi cắt kết nối sớm (lô đồng bộ cuối chỉ chờ 20 giây)
// KHÔNG làm hàm dừng: đã thử gọi rồi ngắt sau 12 giây, hàm vẫn chạy tới khi xong cả evaluate lẫn metrics.
// Có bước chấm / kéo số liệu THẤT BẠI → trả mã 500 để workflow GitHub báo đỏ và tự thử lại (trước đây lỗi vẫn trả 200, không ai biết).
// "Bỏ qua" hoặc "đang có lần chạy khác" (account "Đánh giá") không tính là lỗi.
const reply = (results: { account: string; ok: boolean; message: string }[], extra: Record<string, unknown> = {}) =>
  NextResponse.json({ results, ...extra }, { status: results.some((x) => !x.ok && x.account !== "Đánh giá") ? 500 : 200 });

export async function GET(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const params = new URL(req.url).searchParams;
  // ifstale=1: chỉ chấm nếu lần chấm thành công gần nhất cách đây > 45 phút (dùng cho lô đồng bộ cuối và lịch dự phòng)
  const minAgeMin = params.get("ifstale") === "1" ? 45 : 0;
  const stepParam = params.get("step");   // evaluate | metrics: chạy RIÊNG từng bước (mỗi bước một lượt gọi, đủ 300 giây + bộ nhớ riêng)
  const only = stepParam === "evaluate" || stepParam === "metrics" ? stepParam : undefined;

  if (params.get("wait") === "1" || only) return reply(await syncEvaluate({ minAgeMin, only }));

  // Mặc định: chấm điểm trong yêu cầu này, xong thì GỌI một lượt khác chạy metrics (không dồn cả hai bước vào một lượt 300 giây)
  const results = await syncEvaluate({ minAgeMin, only: "evaluate" });
  if (!results.some((x) => x.account === "Đánh giá tự động")) return reply(results);   // bỏ qua (vừa chấm) / đang có lần chạy khác → không nối
  const next = new URL(req.url); next.searchParams.set("step", "metrics"); next.searchParams.delete("ifstale");
  try {
    await fetch(next, { headers: { authorization: req.headers.get("authorization") ?? "" }, signal: AbortSignal.timeout(20_000) });   // lượt metrics chạy tiếp dù ngắt kết nối
  } catch (e) { if (!(e instanceof Error && /abort|timeout/i.test(e.name + e.message))) console.error("không gọi được lượt metrics", e); }
  return reply(results, { metrics: "đã gọi lượt riêng" });
}
