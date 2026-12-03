import "server-only";
import { sb } from "@/lib/supabase/admin";

// Bảng tổng hợp video dựng trong SQL (migration 089; thiết kế: docs/THIET-KE-LAM-MOI-VIDEO-TRONG-SQL.md).
// Pha A–B: chỉ NẠP và ĐỐI CHIẾU — chưa trang nào đọc sales.video_daily. Mọi lỗi chỉ trả về, không ném (không làm hỏng lần làm mới bảng tổng hợp).
const missing = (e: { code?: string; message?: string } | null) => !!e && (e.code === "PGRST202" || e.code === "42883" || e.code === "42P01" || /could not find the function|does not exist/i.test(e.message ?? ""));
export type VideoRefresh = { ok: boolean; skipped?: boolean; error?: string; fact?: unknown; daily?: unknown; growth?: unknown; ms: number };

const dayStr = (d: Date) => d.toISOString().slice(0, 10);
const addDay = (s: string, n: number) => dayStr(new Date(Date.parse(`${s}T00:00:00Z`) + n * 86_400_000));

// Tăng dần (mặc định): chỉ bài có updated_at mới; full = dựng lại cả 360 ngày theo từng khoảng 60 ngày (mỗi lượt gọi < giới hạn 8 giây của kết nối)
export async function refreshVideoDaily(opts: { full?: boolean } = {}): Promise<VideoRefresh> {
  const t0 = Date.now();
  try {
    const db = sb.sales();
    let fact: unknown = null;
    if (opts.full) {
      const today = dayStr(new Date(Date.now() + 7 * 3_600_000));   // ngày VN
      const startedAt = new Date().toISOString();   // mốc cho các lần nạp tăng dần sau này (gửi kèm ở lượt cuối)
      const parts: unknown[] = [];
      for (let lo = -359; lo <= 0; lo += 60) {
        const last = lo + 60 > 0;
        const { data, error } = await db.rpc("refresh_video_fact", { p_from: addDay(today, lo), p_to: addDay(today, Math.min(lo + 60, 1)), ...(last ? { p_mark_at: startedAt } : {}) });
        if (error) return missing(error) ? { ok: false, skipped: true, error: "Chưa chạy migration 089", ms: Date.now() - t0 } : { ok: false, error: `refresh_video_fact: ${error.message}`, ms: Date.now() - t0 };
        parts.push(data);
      }
      fact = parts;
    } else {
      const { data, error } = await db.rpc("refresh_video_fact");
      if (error) return missing(error) ? { ok: false, skipped: true, error: "Chưa chạy migration 089", ms: Date.now() - t0 } : { ok: false, error: `refresh_video_fact: ${error.message}`, ms: Date.now() - t0 };
      fact = data;
      if ((data as { skipped?: boolean } | null)?.skipped) return { ok: false, skipped: true, error: "Chưa dựng đầy đủ lần đầu — bấm “Dựng đầy đủ” trước", fact, ms: Date.now() - t0 };
    }
    const d = await db.rpc("refresh_video_daily");
    if (d.error) return { ok: false, error: `refresh_video_daily: ${d.error.message}`, fact, ms: Date.now() - t0 };
    // Lượt xem tăng theo ngày (migration 101) → cột "Lượt xem" (tăng trong kỳ lọc) và "View 3N": lỗi / chưa chạy migration thì hai cột đó hiện "—", không làm hỏng lần làm mới
    // Hai lệnh RIÊNG (mỗi lệnh < 8 giây của kết nối API; gộp một lệnh bị "statement timeout" khi database bận): thị trường kênh trước, rồi gom view theo ngày
    const cm = await db.rpc("refresh_channel_market");
    if (cm.error) console.error("[video-daily] refresh_channel_market lỗi (thị trường kênh có thể cũ):", cm.error.message);
    // Lệnh gom view hay bị "statement timeout" đúng lúc làm mới bảng tổng hợp (database đang bận) → thử lại tối đa 3 lần, cách nhau 3 / 6 giây
    let g = await db.rpc("refresh_video_views");
    for (let a = 1; a <= 2 && g.error && /timeout/i.test(g.error.message); a++) {
      await new Promise((r) => setTimeout(r, 3000 * a));
      g = await db.rpc("refresh_video_views");
    }
    if (g.error) console.error("[video-daily] refresh_video_views lỗi (View / View 3N sẽ không mới):", g.error.message);   // trước đây lỗi này bị nuốt im lặng → số View đứng yên từ 21/11
    return { ok: true, fact, daily: d.data, growth: g.error ? { error: g.error.message } : g.data, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e), ms: Date.now() - t0 };
  }
}

// Đối chiếu video_daily với bảng cũ spu_video_daily (không ghi gì)
export async function checkVideoDaily() {
  const { data, error } = await sb.sales().rpc("video_parity");
  if (error) return { ok: false, error: missing(error) ? "Chưa chạy migration 089" : error.message };
  const p = data as { only_old: number; only_new: number; diff_videos: number };
  return { ok: p.only_old === 0 && p.only_new === 0 && p.diff_videos === 0, ...p };
}

// Lưới an toàn: dựng lại bảng view theo ngày (video_views_daily) bằng 2 lệnh riêng, mỗi lệnh < 8 giây của kết nối API.
// Gọi từ cron "chốt" (/api/cron/spu-summary?ifchanged=1) — 25/11/2026: lần làm mới 08:39 bị timeout khiến cột View / View 3N (K0005 hiện 29 / 0) cũ hơn cờ Win Traffic (tính trực tiếp) hơn một ngày.
// LUÔN dựng lại, KHÔNG so "ngày lớn nhất" để quyết định: social.post_daily upsert theo (bài, ngày) nên một lượt đồng bộ sau trong CÙNG NGÀY chỉ ghi đè dòng cũ
// (K0005: 00:05 ghi 6.963 view, 08:30 ghi 56.912 view, ngày lớn nhất không đổi) → so ngày sẽ báo "đã mới" trong khi số đã khác hẳn. Dựng lại chỉ mất ~3 giây, chạy tối đa 3 lần/ngày.
export async function rebuildVideoViews(): Promise<{ ran: boolean; reason: string; result?: unknown }> {
  try {
    const db = sb.sales();
    const [v, p] = await Promise.all([
      db.from("video_views_daily").select("day").order("day", { ascending: false }).limit(1).maybeSingle(),
      sb.social().from("post_daily").select("date").order("date", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const have = (v.data?.day as string | undefined) ?? "—", src = (p.data?.date as string | undefined) ?? "—";
    const cm = await db.rpc("refresh_channel_market");
    if (cm.error) console.error("[video-daily] refresh_channel_market lỗi:", cm.error.message);
    let g = await db.rpc("refresh_video_views");
    for (let a = 1; a <= 2 && g.error && /timeout/i.test(g.error.message); a++) { await new Promise((r) => setTimeout(r, 3000 * a)); g = await db.rpc("refresh_video_views"); }
    if (g.error) { console.error("[video-daily] lưới an toàn dựng lại view LỖI:", g.error.message); return { ran: true, reason: `dựng lại LỖI (bảng đang ở ${have}, nguồn ${src}): ${g.error.message}` }; }
    return { ran: true, reason: `đã dựng lại (trước đó ở ${have}, nguồn ${src})`, result: g.data };
  } catch (e) { return { ran: false, reason: e instanceof Error ? e.message : String(e) }; }
}
