"use server";

import { requireActionUser } from "@/lib/session";
import { fetchAll, sb } from "@/lib/supabase/admin";
import { getAccounts } from "@/lib/data";
import { getTeams } from "@/lib/pipeline";
import { expandCodes, loadSpuAliases } from "@/lib/spu-alias";
import type { SpuVideo } from "@/lib/spu-videos";

// Danh sách video của MỘT SPU mà MỘT team đã đăng trong khoảng ngày (ngăn "Video đã lên" ở bảng Thống kê SPU của QLHH, giống ngăn video của trang Theo dõi SPU).
// Chỉ Quản lý, hoặc trưởng nhóm xem team của mình. Bài đăng gắn mã SPU (kể cả mã cũ đã gộp), kênh thuộc team, video / reel, mới nhất trước.
// Trả đúng kiểu SpuVideo của trang Theo dõi đẩy hàng để hai ngăn dùng chung components/VideoList
export type TeamVideos = { ok: true; items: SpuVideo[]; capped: boolean } | { ok: false; error: string };
const PLAT: Record<string, SpuVideo["platform"]> = { facebook: "FB", instagram: "IG", tiktok: "TT", youtube: "YT" };
const MAX = 400;
const fail = (error: string): TeamVideos => ({ ok: false, error });

export async function loadTeamSpuVideos(input: { code: string; teamId: string; from: string; to: string }): Promise<TeamVideos> {
  const user = await requireActionUser(["admin", "rnd"]);
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,20}$/.test(code) || !/^\d{4}-\d{2}-\d{2}$/.test(input.from) || !/^\d{4}-\d{2}-\d{2}$/.test(input.to)) return fail("Tham số không hợp lệ");
  if (user.role !== "admin" && user.team_id !== input.teamId) return fail("Chỉ xem được video của team mình");
  if (!(await getTeams(true)).some((t) => t.id === input.teamId)) return fail("Không tìm thấy team");
  const channels = (await getAccounts()).filter((a) => a.team_id === input.teamId);
  if (!channels.length) return { ok: true, items: [], capped: false };
  const byId = new Map(channels.map((c) => [c.id, c]));
  const codes = expandCodes(await loadSpuAliases(), [code]);
  type Row = { id: string; channel_id: string; published_at: string; message: string | null; permalink_url: string | null; thumbnail_url: string | null; views: number | null };
  const rows: Row[] = [];
  const ids = channels.map((c) => c.id);
  for (let i = 0; i < ids.length; i += 100) {
    rows.push(...await fetchAll<Row>((a, b) =>
      sb.social().from("posts").select("id, channel_id, published_at, message, permalink_url, thumbnail_url, views")
        .in("channel_id", ids.slice(i, i + 100)).in("kind", ["video", "reel"]).overlaps("product_codes", codes)
        .gte("published_at", `${input.from}T00:00:00+07:00`).lte("published_at", `${input.to}T23:59:59+07:00`)
        .order("published_at", { ascending: false }).order("id").range(a, b)));
  }
  rows.sort((x, y) => (x.published_at < y.published_at ? 1 : x.published_at > y.published_at ? -1 : 0));
  const day = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);
  const teamName = (await getTeams(true)).find((t) => t.id === input.teamId)?.name ?? null;
  const items = rows.slice(0, MAX).map((r): SpuVideo => {
    const ch = byId.get(r.channel_id);
    return {
      id: r.id, channel: ch?.name ?? "—", platform: PLAT[ch?.platform ?? ""] ?? "FB", team: teamName, date: day(r.published_at), views: Number(r.views ?? 0), url: r.permalink_url, thumb: r.thumbnail_url,
      title: String(r.message ?? "").replace(/#[\p{L}\p{N}_]+/gu, "").trim() || "(không có nội dung)",
    };
  });
  return { ok: true, items, capped: rows.length > MAX };
}
