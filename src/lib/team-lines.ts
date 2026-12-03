import "server-only";
import { sb } from "@/lib/supabase/admin";
import { monthRanges } from "@/lib/read-split";

// Bảng chứa sẵn sales.tr_lines cho mọi team (migration 093 + 094). tr_lines tự tính trực tiếp khi bảng "cũ" (dirty), nên gọi hàm này chỉ để LẤY LẠI tốc độ — không ảnh hưởng độ đúng.
// Từ migration 112: chỉ dựng lại các THÁNG bị đánh dấu (sales.team_lines_dirty) — tháng cũ không đổi thì không đụng tới; cờ "cũ toàn bảng" hoặc force mới dựng cả bảng.
// Dựng lại THEO TỪNG TEAM (mỗi lượt gọi < giới hạn 8 giây của kết nối; dựng cả bảng một câu từng bị "statement timeout"), rồi một bước chốt: chỉ đặt "sạch" nếu không có dữ liệu nguồn nào đổi trong lúc dựng.
// Không ném lỗi: chưa chạy migration / hết thời gian thì bỏ qua (QLHH vẫn chạy bằng đường tính trực tiếp).
const isTimeout = (m?: string) => /timeout|canceling statement/i.test(m ?? "");

// Các đoạn ngày [từ, đến) phủ TOÀN BỘ dữ liệu, mỗi đoạn 1 tháng; đoạn đầu không chặn dưới, đoạn cuối không chặn trên
export function dateSlices(today: string, firstCut = "2026-01-01"): [string | null, string | null][] {
  const cuts: string[] = [];
  for (let d = new Date(`${firstCut}T00:00:00Z`); d.toISOString().slice(0, 10) <= today; d.setUTCMonth(d.getUTCMonth() + 1)) cuts.push(d.toISOString().slice(0, 10));
  return [null, ...cuts].map((from, i) => [from, cuts[i] ?? null]);
}

export async function refreshTeamLines(force = false): Promise<{ ok: boolean; skipped?: boolean; clean?: boolean; rows?: number; teams?: number; error?: string }> {
  try {
    const db = sb.sales();
    let months: [string, string][] | null = null;   // null = dựng cả bảng
    if (!force) {
      const m = await db.from("team_lines_meta").select("dirty").eq("id", 1).maybeSingle();
      if (m.error) return { ok: false, error: m.error.message };   // chưa có migration 093
      if (m.data && m.data.dirty === false) {
        const d = await db.from("team_lines_dirty").select("month").order("month");   // chưa có migration 112 → bảng này không có → coi như sạch (như trước)
        const list = d.error ? [] : (d.data ?? []).map((r) => String(r.month));
        if (!list.length) return { ok: true, skipped: true };
        months = monthRanges(list);
      }
    }
    const begin = await db.rpc("team_lines_begin");
    if (begin.error) return { ok: false, error: begin.error.message };   // chưa chạy migration 094
    const teams = await db.rpc("team_lines_teams");
    if (teams.error) return { ok: false, error: teams.error.message };
    const list = (teams.data as string[] | null) ?? [];
    // Mỗi team dựng theo từng đoạn 1 tháng (migration 108; đo 27/11: đoạn 2 tháng của team lớn đã mất ~3,3 giây khi database rảnh — quá sát) để mỗi lệnh xong dưới 8 giây; chưa chạy 108 → dựng cả team một lệnh như cũ
    const slices = dateSlices(new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10));
    let byRange = true;
    const call = async (fn: string, args: Record<string, unknown>) => {
      let res = await db.rpc(fn, args);
      for (let a = 0; a < 2 && res.error && isTimeout(res.error.message); a++) {
        await new Promise((r) => setTimeout(r, 1500 * (a + 1)));
        res = await db.rpc(fn, args);
      }
      return res;
    };
    for (const team of list) {
      if (months) {   // chỉ các tháng bị đánh dấu
        for (const [from, to] of months) {
          const res = await call("team_lines_part_range", { p_team: team, p_from: from, p_to: to });
          if (res.error) return { ok: false, error: `team_lines_part_range(${team}, ${from} → ${to}): ${res.error.message}`, teams: list.length };
        }
        continue;
      }
      if (byRange) {
        for (const [from, to] of slices) {
          const res = await call("team_lines_part_range", { p_team: team, p_from: from, p_to: to });
          if (res.error && (res.error.code === "PGRST202" || /could not find the function/i.test(res.error.message))) { byRange = false; break; }
          if (res.error) return { ok: false, error: `team_lines_part_range(${team}, ${from ?? "…"} → ${to ?? "…"}): ${res.error.message}`, teams: list.length };
        }
        if (byRange) continue;
      }
      const res = await call("team_lines_part", { p_team: team });
      if (res.error) return { ok: false, error: `team_lines_part(${team}): ${res.error.message}`, teams: list.length };
    }
    const fin = await db.rpc("team_lines_finish", months ? { p_started: begin.data, p_full: false } : { p_started: begin.data });
    if (fin.error) return { ok: false, error: fin.error.message };
    const d = fin.data as { clean?: boolean; rows?: number } | null;
    return { ok: true, clean: !!d?.clean, rows: d?.rows, teams: list.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
