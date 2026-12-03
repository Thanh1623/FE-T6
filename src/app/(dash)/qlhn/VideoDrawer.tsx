"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { fmtCompact } from "@/lib/format";
import type { SpuVideo } from "@/lib/spu-videos";
import VideoList from "@/components/VideoList";
import DrawerShell from "@/app/(dash)/spu/DrawerShell";
import { loadTeamSpuVideos } from "./video-actions";

// Ngăn "Video đã lên của <SPU>" mở từ cột Video của bảng Thống kê SPU. DÙNG CHUNG khung (DrawerShell) và danh sách / lọc / tìm kiếm (components/VideoList)
// với ngăn video của trang Theo dõi đẩy hàng — chỉ phần đầu (số liệu) và nguồn dữ liệu (một team, một khoảng ngày) là của QLHH.
const dmy = (d: string) => d.split("-").reverse().join("/");

export default function VideoDrawer({ code, name, teamId, teamName, from, to, count, onClose }: {
  code: string; name: string; teamId: string; teamName: string; from: string; to: string; count: number; onClose: () => void;
}) {
  const [items, setItems] = useState<SpuVideo[] | null>(null), [err, setErr] = useState(""), [capped, setCapped] = useState(false);
  useEffect(() => {
    let alive = true;
    loadTeamSpuVideos({ code, teamId, from, to })
      .then((r) => { if (!alive) return; if (r.ok) { setItems(r.items); setCapped(r.capped); } else setErr(r.error); })
      .catch(() => { if (alive) setErr("Không tải được danh sách video (database đang bận?). Đóng rồi mở lại sau ít phút."); });
    return () => { alive = false; };
  }, [code, teamId, from, to]);
  const views = (items ?? []).reduce((n, x) => n + x.views, 0), channels = new Set((items ?? []).map((x) => x.channel)).size;
  const postsHref = `/posts?spu=${encodeURIComponent(code)}&kind=video&range=custom&from=${from}&to=${to}&team=${teamId}`;
  return createPortal(
    <DrawerShell closeHref={postsHref} onClose={onClose} title={`Video đã lên của ${code}`}>
      <header className="border-b border-line px-5 pb-3 pr-14 pt-3.5">
        <h2 className="line-clamp-1 text-sm font-semibold leading-snug" title={name}>{name}</h2>
        <p className="text-xs text-ink-2"><span className="font-mono font-bold text-ink-1">{code}</span> · team {teamName} · {dmy(from)}{from === to ? "" : ` – ${dmy(to)}`}</p>
        <div className="mt-2.5 grid grid-cols-3 gap-3">
          {([["Video", items ? items.length : count], ["Lượt xem", items ? fmtCompact(views) : "—"], ["Kênh", items ? channels : "—"]] as const).map(([l, v]) => (
            <div key={l} className="min-w-0"><div className="truncate text-2xs font-medium uppercase tracking-wide text-ink-muted">{l}</div><div className="text-base font-bold tabular-nums leading-tight">{v}</div></div>))}
        </div>
      </header>

      {err ? <p className="px-5 py-10 text-center text-sm text-bad">{err}</p>
        : !items ? <p className="px-5 py-10 text-center text-sm text-ink-muted">Đang tải video…</p>
        : <VideoList all={items} fixedTeam emptyAll="Team chưa đăng video nào cho SPU này trong khoảng ngày đang xem." />}
      {capped && <p className="border-t border-line px-5 py-2 text-center text-xs text-ink-muted">Chỉ hiện {items?.length} video mới nhất; xem đầy đủ ở trang Bài đăng.</p>}

      <footer className="flex items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-xs">
        <span className="text-ink-muted">Bài đăng gắn mã SPU của team</span>
        <a href={postsHref} className="font-medium text-accent hover:underline">Xem trong Bài đăng →</a>
      </footer>
    </DrawerShell>, document.body);
}
