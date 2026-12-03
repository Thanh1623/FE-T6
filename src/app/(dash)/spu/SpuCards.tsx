import Link from "next/link";
import ZoomThumb from "./ZoomThumb";
import { ACTION_LABEL, type View } from "@/lib/spu-tracking";
import { fmtInt } from "@/lib/format";

// Theo dõi đẩy hàng trên ĐIỆN THOẠI: mỗi SPU một thẻ (thay bảng 13 cột). Chỉ giữ số hay xem: tồn, bán trong kỳ, video, view, view 3 ngày, trạng thái, gợi ý.
// Các cột còn lại (có thể bán, đang về, số team, thời gian tồn) xem trên máy tính. Dữ liệu và cách tính giống hệt bảng.
export default function SpuCards({ rows, days, sort, dir, sorts, links, icons }: {
  rows: View[]; days: number; sort: string; dir: "asc" | "desc";
  sorts: { key: string; label: string; href: string }[];
  links: Record<string, string>;   // mã SPU → địa chỉ mở ngăn video
  icons: Record<string, string>;
}) {
  const num = (n: number | null | undefined) => (n === null || n === undefined ? "—" : fmtInt(n));
  return (
    <div className="space-y-2 lg:hidden">
      <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 text-xs">
        <span className="flex-none text-ink-muted">Xếp theo</span>
        {sorts.map((s) => (
          <Link key={s.key} href={s.href} prefetch={false} scroll={false} aria-current={sort === s.key ? "true" : undefined}
            className={`flex-none whitespace-nowrap rounded-full border px-3 py-1.5 ${sort === s.key ? "border-accent bg-accent/10 font-semibold text-accent" : "border-line bg-surface text-ink-2"}`}>
            {s.label}{sort === s.key ? (dir === "asc" ? " ▲" : " ▼") : ""}
          </Link>
        ))}
      </div>
      <ul className="space-y-2">
        {rows.map((v) => {
          const r = v.row, f = v.flags, a = v.action ? ACTION_LABEL[v.action] : null;
          const status = f.star ? ["★ Ngôi sao", "text-[var(--star)]"] : f.win ? ["Win Đơn hàng", "text-good"] : f.winTraffic ? ["Win Traffic", "text-accent"] : null;
          const stats: [string, React.ReactNode][] = [
            ["Tồn", <span key="t" className={f.inStock ? "" : "text-ink-muted"}>{fmtInt(v.stock)}</span>],
            [`Bán ${days}N`, num(v.sold)],
            ["View", num(v.views)],
            ["View 3N", v.views3 == null ? "—" : v.views3 > 0 ? <span key="v" className="text-good">+{fmtInt(v.views3)}</span> : "0"],
          ];
          return (
            <li key={r.code} className="rounded-xl border border-line bg-surface p-3">
              <div className="flex items-start gap-2.5">
                {r.image
                  ? <ZoomThumb src={r.image} alt={r.name} />
                  : <span className="flex h-10 w-10 flex-none items-center justify-center rounded-md bg-grid text-lg" aria-hidden>{icons[r.group]}</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <b className="font-mono">{r.code}</b>
                    {status && <span className={`flex-none text-xs font-semibold ${status[1]}`}>{status[0]}</span>}
                  </div>
                  <div className="truncate text-sm text-ink-2">{r.name}</div>
                </div>
              </div>
              <dl className="mt-2 grid grid-cols-4 gap-1 text-center">
                {stats.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="truncate text-2xs text-ink-muted">{label}</dt>
                    <dd className="truncate text-sm font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs">
                <span className="min-w-0 truncate text-ink-2">{a ? a.label : ""}</span>
                {v.videos > 0
                  ? <Link href={links[r.code]} scroll={false} prefetch={false} className="-my-1.5 flex-none rounded-md px-2 py-1.5 font-semibold text-accent">{fmtInt(v.videos)} video ›</Link>
                  : <span className="flex-none text-ink-muted">Chưa có video</span>}
              </div>
            </li>
          );
        })}
        {rows.length === 0 && <li className="rounded-xl border border-line bg-surface p-8 text-center text-ink-muted">Không có SPU nào khớp bộ lọc.</li>}
      </ul>
    </div>
  );
}
