"use client";

import { useState } from "react";
import { fmtCompact, fmtInt } from "@/lib/format";
import type { KpiRule } from "@/lib/kpi-constants";
import type { SpuVideo } from "@/lib/spu-videos";
import { videoWinOf } from "@/lib/video-win";
import Paged from "@/components/Paged";
import VideoThumb from "@/app/(dash)/spu/VideoThumb";
import { VIEW_FILTERS, type DrawerMode, type ViewFilter } from "@/app/(dash)/spu/drawer-filters";

// MỘT module danh sách video dùng chung cho mọi ngăn "Video đã đăng": trang Theo dõi đẩy hàng (spu/SpuDrawerView) và bảng Thống kê SPU của QLHH (qlhn/VideoDrawer).
// Gồm: tiêu đề + đếm, chế độ (Mới nhất / Nhiều view / Danh sách team), tìm kiếm, lọc team / nền tảng / lượt xem, phân trang. Cha phải là cột flex có chiều cao cố định (ngăn trượt).
// Sửa ở đây là cả hai nơi cùng đổi. videoWin: có thì có lọc + nhãn Video Win; không có (nơi chưa có số liệu 3 ngày đầu) thì ẩn.
export const PLATFORM: Record<string, { label: string; cls: string }> = {
  FB: { label: "FB", cls: "bg-[#1877f2] text-white" }, IG: { label: "IG", cls: "bg-[#c13584] text-white" }, TT: { label: "TT", cls: "bg-ink-1 text-page" }, YT: { label: "YT", cls: "bg-[#d03b3b] text-white" },
};
const dmy = (iso: string) => iso.split("-").reverse().join("/");
const chipCls = (on: boolean) => `rounded-md border px-2.5 py-0.5 ${on ? "border-accent bg-accent/10 font-medium text-accent" : "border-line text-ink-2 hover:bg-grid"}`;
const MODES: [DrawerMode, string][] = [["new", "Mới nhất"], ["views", "Nhiều view"], ["team", "Danh sách team"]];
type WinKpi = { rules: KpiRule[]; match: "all" | "any" };
// Video Win: chấm RIÊNG TỪNG VIDEO theo ngưỡng ở trang KPI, dựa trên số liệu N ngày đầu kể từ ngày đăng (first3d); chưa có thì dùng số hiện tại
const isWin = (x: SpuVideo, kpi: WinKpi) => videoWinOf(x.first3d ?? { views: x.views }, kpi);

function VideoRow({ x, top, win }: { x: SpuVideo; top: number; win: boolean }) {
  const best = x.views === top && top > 0, pl = PLATFORM[x.platform] ?? PLATFORM.FB;
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <VideoThumb src={x.thumb} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-semibold leading-snug">{win && <span className="mr-1.5 rounded bg-good/15 px-1.5 py-px align-middle text-2xs font-bold text-good" title="Đạt tiêu chí Video Win">WIN</span>}{x.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-2">
          <span className={`rounded px-1.5 py-px text-2xs font-bold ${pl.cls}`}>{pl.label}</span>
          <span className="truncate">{x.channel}</span><span className="text-ink-muted">· {dmy(x.date)}</span>
        </p>
      </div>
      <div className="flex-none text-right">
        <div className={`text-base font-bold tabular-nums ${best ? "text-[var(--star)]" : ""}`}>{fmtCompact(x.views)}</div>
        <div className="text-2xs text-ink-muted">{best ? "★ cao nhất" : "views"}</div>
      </div>
    </li>
  );
}

export default function VideoList({ all, videoWin, initMode = "new", initTeam = null, initView = "all", fixedTeam = false, onSync, emptyAll = "Chưa có video nào trong kỳ đang xem." }: {
  all: SpuVideo[]; videoWin?: WinKpi; initMode?: DrawerMode; initTeam?: string | null; initView?: ViewFilter;
  fixedTeam?: boolean;                                              // true: chỉ một team (QLHH) → ẩn ô chọn team và chế độ "Danh sách team"
  onSync?: (mode: DrawerMode, team: string | null, view: ViewFilter) => void;   // báo lên cha khi đổi chế độ / team / lượt xem (trang Theo dõi đẩy hàng ghi lên địa chỉ trang)
  emptyAll?: string;
}) {
  const [mode, setMode] = useState<DrawerMode>(fixedTeam && initMode === "team" ? "new" : initMode);
  const [team, setTeam] = useState<string | null>(fixedTeam ? null : initTeam);
  const [view, setView] = useState<ViewFilter>(initView === "win" && !videoWin ? "all" : initView);
  const [q, setQ] = useState(""), [plat, setPlat] = useState("");   // tìm kiếm + nền tảng chỉ lọc trong ngăn (không ghi lên địa chỉ trang)
  const sync = (m: DrawerMode, t: string | null, w: ViewFilter) => { setMode(m); setTeam(t); setView(w); onSync?.(m, t, w); };
  const allTeams = [...new Set(all.map((x) => x.team ?? "Chưa gán team"))];
  const platforms = [...new Set(all.map((x) => x.platform))];
  const needle = q.trim().toLowerCase();
  // Lọc: team (nếu chọn), nền tảng, từ khoá, lượt xem tối thiểu hoặc chỉ Video Win
  const list = all.filter((x) => (!team || (x.team ?? "Chưa gán team") === team) && (!plat || x.platform === plat)
    && (!needle || `${x.title} ${x.channel} ${x.team ?? ""}`.toLowerCase().includes(needle))
    && (view === "all" || (view === "win" ? !!videoWin && isWin(x, videoWin) : x.views >= Number(view))));
  const top = list.reduce((m, x) => Math.max(m, x.views), 0);
  const winCount = videoWin ? list.filter((x) => isWin(x, videoWin)).length : 0;
  const teamNames = [...new Set(list.map((x) => x.team ?? "Chưa gán team"))];
  const byTeam = teamNames.map((name) => {
    const vs = list.filter((x) => (x.team ?? "Chưa gán team") === name);
    return { name, vs, views: vs.reduce((n, x) => n + x.views, 0) };
  }).sort((x, y) => y.views - x.views);
  const flat = mode === "views" ? [...list].sort((x, y) => y.views - x.views) : list;
  const modes = fixedTeam ? MODES.filter(([k]) => k !== "team") : MODES;
  const views = videoWin ? VIEW_FILTERS : VIEW_FILTERS.filter(([k]) => k !== "win");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pb-2 pt-3">
        <h3 className="text-sm font-semibold">{mode === "team" ? "Team đã đăng" : "Video đã đăng"} <span className="ml-1 font-normal text-ink-muted">{fmtInt(list.length)}{list.length !== all.length ? ` / ${fmtInt(all.length)}` : ""} video{videoWin ? ` · ${fmtInt(winCount)} win` : ""}{fixedTeam ? "" : ` · ${fmtInt(teamNames.length)} team`}</span></h3>
        <div className="flex gap-0.5 rounded-md bg-grid p-0.5 text-xs">
          {modes.map(([k, l]) => <button key={k} type="button" onClick={() => sync(k, team, view)} className={`rounded px-2.5 py-1 ${mode === k ? "bg-surface font-medium shadow-sm" : "text-ink-2 hover:text-ink-1"}`}>{l}</button>)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line px-5 py-2.5 text-xs">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tiêu đề, kênh…" aria-label="Tìm video" className="h-8 min-w-0 flex-1 basis-40 rounded-md border border-line bg-surface px-2.5 text-xs" />
        {!fixedTeam && <label className="flex items-center gap-1.5"><span className="text-ink-muted">Team</span>
          <select value={team ?? ""} onChange={(e) => sync(mode, e.target.value || null, view)} className="h-8 max-w-36 rounded-md border border-line bg-surface px-1.5">
            <option value="">Tất cả ({fmtInt(all.length)})</option>
            {allTeams.map((t) => <option key={t} value={t}>{t} ({fmtInt(all.filter((x) => (x.team ?? "Chưa gán team") === t).length)})</option>)}
          </select></label>}
        {platforms.length > 1 && <label className="flex items-center gap-1.5"><span className="text-ink-muted">Nền tảng</span>
          <select value={plat} onChange={(e) => setPlat(e.target.value)} className="h-8 rounded-md border border-line bg-surface px-1.5"><option value="">Tất cả</option>{platforms.map((x) => <option key={x} value={x}>{(PLATFORM[x] ?? PLATFORM.FB).label}</option>)}</select></label>}
        <div className="flex flex-wrap items-center gap-1.5"><span className="text-ink-muted">Lượt xem</span>
          {views.map(([k, l]) => <button key={k} type="button" onClick={() => sync(mode, team, k)} className={chipCls(view === k)}>{l}</button>)}</div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-line">
        {mode === "team" ? (
          <ul className="divide-y divide-line">
            {byTeam.map((g) => {
              const wins = videoWin ? g.vs.filter((x) => isWin(x, videoWin)).length : 0;
              const channels = new Set(g.vs.map((x) => x.channel)).size;
              return (
                <li key={g.name}>
                  <button type="button" onClick={() => sync("new", g.name, view)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-grid/60" title={`Xem video của ${g.name}`}>
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-accent/10 text-sm font-bold text-accent" aria-hidden>{g.name.slice(0, 2).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{g.name}</div>
                      <div className="mt-0.5 text-xs text-ink-2">{fmtInt(g.vs.length)} video · {fmtInt(channels)} kênh{wins ? <> · <b className="text-good">{fmtInt(wins)} win</b></> : null}</div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-md bg-grid"><div className="h-full rounded-md bg-accent" style={{ width: `${Math.max(4, (g.views / Math.max(1, byTeam[0].views)) * 100)}%` }} /></div>
                    </div>
                    <div className="flex-none text-right">
                      <div className="text-base font-bold tabular-nums text-accent">{fmtCompact(g.views)}</div>
                      <div className="text-2xs text-ink-muted">views</div>
                    </div>
                    <span className="text-ink-muted" aria-hidden>›</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="divide-y divide-line"><Paged as="item" size={20} resetKey={`${team}|${view}|${mode}|${plat}|${needle}`}>{flat.map((x, i) => <VideoRow key={x.id || i} x={x} top={top} win={!!videoWin && isWin(x, videoWin)} />)}</Paged></ul>
        )}
        {!list.length && <p className="px-5 py-10 text-center text-sm text-ink-muted">{all.length ? "Không có video nào khớp bộ lọc." : emptyAll}</p>}
      </div>
    </>
  );
}
