"use client";

import { useState } from "react";
import Link from "next/link";
import { fmtCompact, fmtInt } from "@/lib/format";
import type { KpiRule } from "@/lib/kpi-constants";
import { ACTION_LABEL, type View } from "@/lib/spu-tracking";
import type { SpuVideo } from "@/lib/spu-videos";
import VideoList from "@/components/VideoList";
import DrawerShell from "./DrawerShell";

import type { DrawerMode, ViewFilter } from "./drawer-filters";
const short = fmtCompact;

// Số liệu nhỏ gọn: nhãn trên, số dưới, cùng một hàng
function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate text-2xs font-medium uppercase tracking-wide text-ink-muted">{label}</div>
      <div className={`text-base font-bold tabular-nums leading-tight ${tone ?? ""}`}>{value}</div>
    </div>
  );
}

// Ngăn "Video đã đăng của mã này" — mở từ cột "Video đã đăng" và "Số team đăng". Phần danh sách / lọc / tìm kiếm là module chung components/VideoList (bảng Thống kê SPU của QLHH dùng chung).
// Máy chủ chỉ nạp danh sách video (SpuDrawer.tsx); chọn chế độ / team / lượt xem chạy NGAY trong trình duyệt (không tải lại cả trang), địa chỉ trang cập nhật bằng history.replaceState.
export default function SpuDrawerView({ v, all, days, initMode, initTeam, defaultTeam, initView, closeHref, postsHrefs, icon, videoWin }: {
  v: View; all: SpuVideo[]; days: number; initMode: DrawerMode; initTeam: string | null; defaultTeam: string | null; initView: ViewFilter; closeHref: string; postsHrefs: Record<string, string>; icon: string;
  videoWin: { rules: KpiRule[]; match: "all" | "any" };
}) {
  const [cur, setCur] = useState<{ team: string | null; view: ViewFilter }>({ team: initTeam, view: initView });   // để nút "Xem trong Bài đăng" theo đúng team / lượt xem đang lọc
  const sync = (m: DrawerMode, t: string | null, w: ViewFilter) => {   // giữ địa chỉ trang đúng với bộ lọc (gửi link / F5 vẫn đúng) mà không điều hướng
    setCur({ team: t, view: w });
    try {
      const u = new URL(window.location.href);
      for (const [k, val] of [["mode", m === "new" ? null : m], ["dt", t ?? (defaultTeam ? "all" : null)], ["dv", w === "all" ? null : w]] as const) { if (val) u.searchParams.set(k, val); else u.searchParams.delete(k); }
      window.history.replaceState(window.history.state, "", u);
    } catch { /* không cập nhật được địa chỉ thì thôi */ }
  };
  const r = v.row, a = v.action ? ACTION_LABEL[v.action] : null;
  return (
    <DrawerShell closeHref={closeHref} title={`Video đã đăng của ${r.code}`}>
      <header className="border-b border-line px-5 pb-3 pr-14 pt-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-grid text-lg" aria-hidden>{icon}</span>
          <div className="min-w-0">
            <h2 className="line-clamp-1 text-sm font-semibold leading-snug" title={r.name}>{r.name}</h2>
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-2"><span className="font-mono font-bold text-ink-1">{r.code}</span> · {r.group} · {r.variants} mã con
              {a && <span className="rounded bg-warn-bg px-2 py-px text-2xs font-semibold text-warn-ink" title={a.hint}>{a.label}</span>}</p>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-4 gap-3">
          <Stat label="Tồn kho" value={fmtInt(v.stock)} />
          <Stat label="Thời gian tồn" value={v.stock && r.ageDays !== null ? `${r.ageApprox ? "≥ " : ""}${r.ageDays} ngày` : "—"} tone={r.ageDays !== null && r.ageDays >= 120 && v.stock ? "text-bad" : ""} />
          <Stat label={`Bán ${days} ngày`} value={v.sold === null ? "—" : fmtInt(v.sold)} />
          <Stat label="Lượt xem" value={v.views === null ? "—" : short(v.views)} tone="text-accent" />
        </div>
      </header>

      <VideoList all={all} videoWin={videoWin} initMode={initMode} initTeam={initTeam} initView={initView} onSync={sync} />

      <footer className="flex items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-xs">
        <span className="text-ink-muted">Bài đăng gắn mã SPU</span>
        <Link href={postsHrefs[`${cur.team ?? ""}|${cur.view}`] ?? postsHrefs["|all"]} className="font-medium text-accent hover:underline">Xem trong Bài đăng →</Link>
      </footer>
    </DrawerShell>
  );
}
