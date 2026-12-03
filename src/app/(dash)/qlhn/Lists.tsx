"use client";

import type { LineStatus, OrderLine, WinRow } from "@/lib/team-report";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import VideoDrawer from "./VideoDrawer";

// Ba bảng danh sách của tab chi tiết: sản phẩm trong đơn hàng, thống kê SPU, SPU win và SP test.
// Cùng một bộ máy: nút lọc + ô tìm + bấm tên cột để sắp xếp + phân trang. Dữ liệu đã tính sẵn ở máy chủ (migration 071).
type Col<T> = {
  h: string;
  n?: boolean;
  cls?: string;
  v: (r: T) => string | number;
  f: (r: T) => ReactNode;
  t?: (r: T) => string;
  x?: (r: T) => string | number;
  ht?: string;
}; // ht: tên đầy đủ khi tiêu đề cột được rút gọn (rê chuột vào tiêu đề / dòng đầu file Excel)   // x: giá trị ghi ra file Excel (bỏ trống = v)
type Filter<T> = {
  id: string;
  label: string;
  full?: string;
  test: (r: T) => boolean;
}; // full: tên đầy đủ khi nhãn nút được rút gọn (rê chuột / tên file xuất)

const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const nf = (n: number) => n.toLocaleString("vi-VN");

function ListTable<T>({
  id,
  rows,
  cols,
  filters,
  txt,
  size,
  col,
  dir,
  empty = "Không có dòng nào khớp.",
  ext,
  exportName,
}: {
  id: string;
  rows: T[];
  cols: Col<T>[];
  filters: Filter<T>[];
  txt: (r: T) => string;
  size: number;
  col: number;
  dir: 1 | -1;
  empty?: string;
  ext?: { listen: string };
  exportName?: string; // có → hiện nút "Xuất Excel": ghi mọi dòng đang khớp nút lọc + ô tìm, đúng thứ tự đang sắp (mọi trang)
}) {
  const [f, setF] = useState(filters[0].id),
    [q, setQ] = useState(""),
    [sort, setSort] = useState({ col, dir }),
    [page, setPage] = useState(1);
  useEffect(() => {
    // ô số trên dashboard bấm vào thì mở bảng này với đúng bộ lọc
    if (!ext) return;
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; f?: string; q?: string }>)
        .detail;
      if (d.id !== ext.listen) return;
      if (d.f && filters.some((x) => x.id === d.f)) setF(d.f);
      if (typeof d.q === "string") setQ(d.q); // tìm sẵn (vd bấm mã đơn ở Thống kê SPU)
      setPage(1);
    };
    window.addEventListener("qlhn-filter", on);
    return () => window.removeEventListener("qlhn-filter", on);
  }, [ext, filters]);
  const counts = useMemo(
    () => filters.map((x) => (rows ?? []).filter(x.test).length),
    [rows, filters],
  );
  const view = useMemo(() => {
    const flt = filters.find((x) => x.id === f) ?? filters[0],
      needle = q.trim().toLowerCase(),
      c = cols[sort.col];
    const base = rows ?? [];
    return base
      .filter(flt.test)
      .filter((r) => !needle || txt(r).toLowerCase().includes(needle))
      .sort((a, b) => {
        const x = c.v(a),
          y = c.v(b);
        return (
          (typeof x === "string"
            ? x.localeCompare(String(y), "vi")
            : x - (y as number)) * sort.dir
        );
      });
  }, [rows, filters, f, q, sort, cols, txt]);
  const len = view.length;
  const pages = Math.max(1, Math.ceil(len / size)),
    p = Math.min(Math.max(1, page), pages),
    from = (p - 1) * size;
  const [exporting, setExporting] = useState(false);
  const exportExcel = async () => {
    setExporting(true);
    try {
      const XLSX = await import("xlsx"); // thư viện lớn: chỉ tải khi bấm xuất
      const data = [
        ["STT", ...cols.map((c) => c.ht ?? c.h)],
        ...view.map((r, i) => [i + 1, ...cols.map((c) => (c.x ?? c.v)(r))]),
      ];
      const sheet = XLSX.utils.aoa_to_sheet(data);
      sheet["!cols"] = data[0].map((_, i) => ({
        wch: Math.min(
          60,
          Math.max(
            ...data.slice(0, 200).map((row) => String(row[i] ?? "").length),
          ) + 2,
        ),
      }));
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Du lieu");
      const flt = filters.find((x) => x.id === f) ?? filters[0];
      XLSX.writeFile(
        book,
        `${exportName}_${flt.full ?? flt.label}${q.trim() ? `_tim-${q.trim()}` : ""}`
          .replace(/[\\/:*?"<>|,]+/g, "")
          .replace(/\s+/g, "-") + ".xlsx",
      );
    } catch (e) {
      alert(`Không xuất được file: ${e instanceof Error ? e.message : "lỗi"}`);
    } finally {
      setExporting(false);
    }
  };
  return (
    <>
      <div className={`tools${exportName ? " one" : ""}`}>
        <div className="seg" role="tablist" aria-label="Lọc">
          {filters.map((x, i) => (
            <button
              key={x.id}
              role="tab"
              type="button"
              title={x.full}
              aria-selected={f === x.id}
              onClick={() => {
                setF(x.id);
                setPage(1);
              }}
            >
              {x.label} {counts[i]}
            </button>
          ))}
        </div>
        {/* ô tìm + nút xuất đi cùng nhau; bảng có nút xuất: bộ lọc, tìm, xuất nằm trên MỘT hàng */}
        <div className="acts">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm kiếm"
            aria-label="Tìm kiếm"
          />
          {exportName && (
            <button
              type="button"
              className="xls"
              onClick={exportExcel}
              disabled={exporting || !view.length}
              title="Tải file Excel các dòng đang lọc (mọi trang)"
            >
              {exporting ? "Đang xuất…" : `⬇ Excel (${nf(view.length)})`}
            </button>
          )}
        </div>
      </div>
      <div className="scroll">
        <table className="dt" id={`${id}-t`}>
          <thead>
            <tr>
              <th className="n">STT</th>
              {cols.map((c, i) => (
                <th
                  key={c.h}
                  title={c.ht}
                  className={`srt${c.n ? " n" : ""}`}
                  data-dir={
                    sort.col === i ? (sort.dir > 0 ? "asc" : "desc") : undefined
                  }
                  onClick={() => {
                    setSort(
                      sort.col === i
                        ? { col: i, dir: -sort.dir as 1 | -1 }
                        : { col: i, dir: c.n ? -1 : 1 },
                    );
                    setPage(1);
                  }}
                >
                  {c.h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.slice(from, from + size).map((r, i) => (
              <tr key={from + i}>
                <td className="n stt">{from + i + 1}</td>
                {cols.map((c) => (
                  <td
                    key={c.h}
                    className={`${c.n ? "n " : ""}${c.cls ?? ""}`}
                    title={c.t?.(r)}
                  >
                    {c.f(r)}
                  </td>
                ))}
              </tr>
            ))}
            {!len && (
              <tr>
                <td colSpan={cols.length + 1} className="hint">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <span>
          {len ? from + 1 : 0}–{Math.min(from + size, len)} / {len}
        </span>
        <span>
          <button
            type="button"
            disabled={p <= 1}
            onClick={() => setPage(p - 1)}
          >
            ‹ Trước
          </button>{" "}
          Trang <b>{p}</b> / {pages}{" "}
          <button
            type="button"
            disabled={p >= pages}
            onClick={() => setPage(p + 1)}
          >
            Sau ›
          </button>
        </span>
      </div>
    </>
  );
}

// ===== Ô số bấm được: danh sách mã đơn hàng tạo nên con số =====
// Bấm số → bảng nhỏ "Mã đơn hàng | Số lượng" (phân trang 10 dòng); bấm mã đơn → nhảy tới bảng DS đơn hàng, đã tìm sẵn đúng đơn đó.
type OrdList = [string, number][];
export type SpuOrders = {
  sold: OrdList;
  done: OrdList;
  moved: OrdList;
  short: OrdList;
};
const POP_SIZE = 10;
const goOrder = (id: string) => {
  window.dispatchEvent(
    new CustomEvent("qlhn-filter", {
      detail: { id: "lines", f: "all", q: id },
    }),
  );
  window.dispatchEvent(new CustomEvent("qlhn-go", { detail: "lines" }));
};
function OrdChip({
  n,
  list,
  title,
  tone,
  bold,
}: {
  n: number;
  list: OrdList;
  title: string;
  tone?: string;
  bold?: boolean;
}) {
  const [open, setOpen] = useState(false),
    [page, setPage] = useState(1),
    [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null),
    box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const down = (e: MouseEvent) => {
      if (
        !box.current?.contains(e.target as Node) &&
        !btn.current?.contains(e.target as Node)
      )
        close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);
  if (!n) return <>–</>;
  if (!list.length) return <>{bold ? <b>{n}</b> : n}</>; // không có danh sách đơn (vd số lấy từ nguồn khác) → chỉ hiện số
  const pages = Math.max(1, Math.ceil(list.length / POP_SIZE)),
    p = Math.min(page, pages);
  const show = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (i) => pages <= 5 || i === 1 || i === pages || Math.abs(i - p) <= 1,
  );
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const r = btn.current!.getBoundingClientRect();
    setPos({
      top: Math.min(r.bottom + 6, window.innerHeight - 120),
      left: Math.max(8, Math.min(r.left - 40, window.innerWidth - 276)),
    });
    setPage(1);
    setOpen(true);
  };
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`oc${tone ? ` oc-${tone}` : ""}${bold ? " oc-b" : ""}`}
        onClick={toggle}
        aria-expanded={open}
        title={`${title}: bấm để xem ${list.length} đơn hàng`}
      >
        {n}
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={box}
            className="qlhn ordpop"
            style={{ top: pos.top, left: pos.left }}
            role="dialog"
            aria-label={title}
          >
            <div className="oph">
              <span>{title}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Mã đơn hàng</th>
                  <th className="n">Số lượng</th>
                </tr>
              </thead>
              <tbody>
                {list.slice((p - 1) * POP_SIZE, p * POP_SIZE).map(([id, q]) => (
                  <tr key={id}>
                    <td>
                      <button
                        type="button"
                        className="ol"
                        onClick={() => {
                          setOpen(false);
                          goOrder(id);
                        }}
                        title="Xem đơn này ở bảng DS đơn hàng"
                      >
                        {id}
                      </button>
                    </td>
                    <td className="n">{q}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pages > 1 && (
              <div className="opp">
                <button
                  type="button"
                  disabled={p <= 1}
                  onClick={() => setPage(p - 1)}
                  aria-label="Trang trước"
                >
                  ‹
                </button>
                {show.map((i, k) => (
                  <Fragment key={i}>
                    {k > 0 && i - show[k - 1] > 1 && <span>…</span>}
                    <button
                      type="button"
                      className={i === p ? "on" : ""}
                      onClick={() => setPage(i)}
                    >
                      {i}
                    </button>
                  </Fragment>
                ))}
                <button
                  type="button"
                  disabled={p >= pages}
                  onClick={() => setPage(p + 1)}
                  aria-label="Trang sau"
                >
                  ›
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

const Pill = ({ tone, children }: { tone: string; children: ReactNode }) => (
  <span className={`pill p-${tone}`}>{children}</span>
);
const code = (c: string) => <b className="code">{c}</b>;

// ===== Sản phẩm trong đơn hàng =====
const ST: Record<LineStatus, [string, string]> = {
  d: ["Hoàn thành", "ok"],
  c: ["Còn hàng, chưa giao", "info"],
  t: ["Thiếu hàng", "bad"],
  m: ["Đang chế tác", "warn"],
  p: ["Chờ lấy hàng", "info"],
  l: ["Đã lấy hàng", "info"],
  g: ["Đang giao hàng", "info"],
  w: ["Chờ giao lại", "warn"],
  r: ["Hoàn trả", "mute"],
};
// Nhãn ngắn của nút lọc (10 nút phải vừa một hàng); bảng và file xuất vẫn ghi tên đầy đủ
const ST_SHORT: Record<LineStatus, string> = {
  d: "Hoàn thành",
  c: "Còn hàng, chưa giao",
  t: "Thiếu hàng",
  m: "Đang chế tác",
  p: "Chờ lấy hàng",
  l: "Đã lấy hàng",
  g: "Đang giao",
  w: "Giao lại",
  r: "Hoàn trả",
};
const RET: Record<string, string> = {
  i: "Đang trả hàng",
  p: "Đã trả một phần",
  f: "Đã trả toàn bộ",
};
const dmy = (d: string) => `${dm(d)}/${d.slice(0, 4)}`;
const lineCols = (staff: Record<string, string>): Col<OrderLine>[] => [
  {
    h: "Ngày đặt",
    v: (r) => r[0] + r[1],
    f: (r) => dm(r[0]),
    x: (r) => dmy(r[0]),
  },
  { h: "Mã đơn hàng", v: (r) => r[1], f: (r) => code(r[1]) },
  {
    h: "Tên sale",
    v: (r) => staff[r[1]] ?? "",
    f: (r) => staff[r[1]] ?? <span className="hint">—</span>,
  },
  { h: "SPU", v: (r) => r[2], f: (r) => code(r[2]) },
  { h: "SKU", v: (r) => r[3], f: (r) => r[3] },
  {
    h: "Tên sản phẩm",
    cls: "nmc",
    v: (r) => r[4],
    t: (r) => r[4],
    f: (r) => r[4],
  },
  { h: "SL", n: true, v: (r) => r[5], f: (r) => <b>{r[5]}</b> },
  {
    h: "Trạng thái",
    v: (r) => r[6],
    x: (r) => ST[r[6]][0] + (r[8] ? ` · ${RET[r[8]]}` : ""),
    f: (r) => (
      <>
        <Pill tone={ST[r[6]][1]}>{ST[r[6]][0]}</Pill>
        {r[8] ? (
          <>
            {" "}
            <Pill tone={r[8] === "i" ? "warn" : "mute"}>{RET[r[8]]}</Pill>
          </>
        ) : null}
      </>
    ),
  },
  {
    h: "Số ngày xử lý",
    n: true,
    v: (r) => r[7],
    x: (r) => (r[6] === "r" ? "" : r[7]),
    f: (r) =>
      r[6] === "d" ? (
        <b>{r[7]} ngày</b>
      ) : r[6] === "r" ? (
        <span className="hint">—</span>
      ) : (
        <span className="hint">chờ {r[7]} ngày</span>
      ),
  },
];
const LINE_FILTERS: Filter<OrderLine>[] = [
  { id: "all", label: "Tất cả", test: () => true },
  ...(["d", "g", "c", "t", "m", "p", "l", "w", "r"] as LineStatus[]).map(
    (s) => ({
      id: s,
      label: ST_SHORT[s],
      full: ST[s][0],
      test: (r: OrderLine) => r[6] === s,
    }),
  ),
];
export function OrderListTable({
  rows,
  staff,
  exportName,
}: {
  rows: OrderLine[];
  staff: Record<string, string>;
  exportName: string;
}) {
  const cols = useMemo(() => lineCols(staff), [staff]);
  const txt = useCallback(
    (r: OrderLine) => `${r[1]} ${r[2]} ${r[3]} ${r[4]} ${staff[r[1]] ?? ""}`,
    [staff],
  ); // tìm được cả theo tên sale
  return (
    <ListTable
      id="lines"
      rows={rows}
      cols={cols}
      filters={LINE_FILTERS}
      txt={txt}
      size={15}
      col={0}
      dir={-1}
      exportName={exportName}
      ext={{ listen: "lines" }}
    />
  );
}

// ===== Thống kê SPU =====
// cls: phân loại tồn kho của CÔNG TY (cùng cách tính trang SPU): hot bán chạy · normal bán thường · slow bán chậm · bad tồn xấu · other chưa có số bán
export type SpuClass = "hot" | "normal" | "slow" | "bad" | "other";
export const CLS_LABEL: Record<SpuClass, [string, string]> = {
  hot: ["Bán chạy", "ok"],
  normal: ["Bán thường", "info"],
  slow: ["Bán chậm", "warn"],
  bad: ["Tồn xấu", "bad"],
  other: ["Chưa xếp", "mute"],
};
export type SpuStatRow = {
  code: string;
  name: string;
  sold: number;
  delivered: number;
  moved: number;
  ord: SpuOrders;
  videos: number;
  ordered: number;
  pos: number;
  eta: string | null;
  stock: number;
  cls: SpuClass;
};
// Còn thiếu = bán − hoàn thành − đang ở khâu giao hàng / hoàn trả
const short = (r: SpuStatRow) => r.sold - r.delivered - r.moved;
// video: khoảng ngày + team để mở trang Bài đăng đã lọc sẵn video của SPU đó
export function SpuStatTable({
  rows,
  today,
  video,
}: {
  rows: SpuStatRow[];
  today: string;
  video: { from: string; to: string; teamId: string; teamName: string };
}) {
  const [openVid, setOpenVid] = useState<SpuStatRow | null>(null); // ngăn "Video đã lên" của một SPU
  const cols: Col<SpuStatRow>[] = [
    { h: "SPU", v: (r) => r.code, f: (r) => code(r.code) },
    {
      h: "Tên sản phẩm",
      cls: "nmc",
      v: (r) => r.name,
      t: (r) => r.name,
      f: (r) => r.name,
    },
    {
      h: "Phân loại",
      ht: "Phân loại tồn kho",
      v: (r) => r.cls,
      f: (r) => <Pill tone={CLS_LABEL[r.cls][1]}>{CLS_LABEL[r.cls][0]}</Pill>,
    },
    { h: "Tồn", n: true, v: (r) => r.stock, f: (r) => r.stock },
    {
      h: "Bán",
      ht: "SL bán",
      n: true,
      v: (r) => r.sold,
      f: (r) => (
        <OrdChip
          n={r.sold}
          list={r.ord.sold}
          title={`${r.code} · SL bán`}
          bold
        />
      ),
    },
    {
      h: "Hoàn thành",
      ht: "SL hoàn thành",
      n: true,
      v: (r) => r.delivered,
      f: (r) => (
        <OrdChip
          n={r.delivered}
          list={r.ord.done}
          title={`${r.code} · hoàn thành`}
        />
      ),
    },
    {
      h: "Giao / hoàn trả",
      ht: "SL đang giao / hoàn trả",
      n: true,
      v: (r) => r.moved,
      f: (r) => (
        <OrdChip
          n={r.moved}
          list={r.ord.moved}
          title={`${r.code} · đang giao / hoàn trả`}
        />
      ),
    },
    {
      h: "Còn thiếu",
      ht: "SL còn thiếu = bán − hoàn thành − đang giao / hoàn trả",
      n: true,
      v: (r) => short(r),
      f: (r) => (
        <OrdChip
          n={short(r)}
          list={r.ord.short}
          title={`${r.code} · còn thiếu`}
          tone="warn"
        />
      ),
    },
    {
      h: "Đã order",
      ht: "SL đã order (PO đang đặt, chưa về)",
      n: true,
      v: (r) => r.ordered,
      f: (r) =>
        r.ordered ? (
          <>
            <b>{nf(r.ordered)}</b>
            {r.pos > 1 && <span className="hint"> ({r.pos} PO)</span>}
          </>
        ) : (
          "–"
        ),
    },
    {
      h: "Dự kiến về",
      v: (r) => r.eta ?? "9999",
      f: (r) =>
        r.eta ? (
          r.eta < today ? (
            <Pill tone="bad">Quá hạn {dm(r.eta)}</Pill>
          ) : (
            dm(r.eta)
          )
        ) : (
          "–"
        ),
    },
    {
      h: "Video",
      ht: "SL video đã lên",
      n: true,
      v: (r) => r.videos,
      f: (r) =>
        r.videos ? (
          <button
            type="button"
            className="oc oc-lnk"
            onClick={() => setOpenVid(r)}
            title="Xem video đã lên của SPU này (team này, trong khoảng ngày đang chọn)"
          >
            {r.videos}
          </button>
        ) : (
          <Pill tone="bad">0</Pill>
        ),
    },
  ];
  const filters: Filter<SpuStatRow>[] = [
    { id: "all", label: "Tất cả mã", test: () => true },
    {
      id: "classified",
      label: "SPU đã phân loại",
      test: (r) => r.cls !== "other",
    },
    { id: "instock", label: "Còn hàng", test: (r) => r.stock > 0 },
    { id: "hot", label: "Bán chạy", test: (r) => r.cls === "hot" },
    { id: "normal", label: "Bán thường", test: (r) => r.cls === "normal" },
    { id: "slow", label: "Bán chậm", test: (r) => r.cls === "slow" },
    { id: "bad", label: "Tồn xấu", test: (r) => r.cls === "bad" },
    { id: "other", label: "Chưa xếp", test: (r) => r.cls === "other" },
    { id: "short", label: "Còn thiếu", test: (r) => short(r) > 0 },
    { id: "po", label: "Có hàng đang order", test: (r) => r.ordered > 0 },
    { id: "novid", label: "Chưa có video", test: (r) => r.videos === 0 },
  ];
  const close = useCallback(() => setOpenVid(null), []);
  return (
    <>
      <ListTable
        id="spu"
        rows={rows}
        cols={cols}
        filters={filters}
        txt={(r) => `${r.code} ${r.name}`}
        size={15}
        col={4}
        dir={-1}
        ext={{ listen: "spu" }}
      />
      {openVid && (
        <VideoDrawer
          code={openVid.code}
          name={openVid.name}
          teamId={video.teamId}
          teamName={video.teamName}
          from={video.from}
          to={video.to}
          count={openVid.videos}
          onClose={close}
        />
      )}
    </>
  );
}

// ===== SPU win và SP test =====
// Cột "Win của team": chấm lại bằng đúng KPI Win nhưng chỉ tính video và đơn của team trong kỳ (lib/team-win.ts); cột "Kết quả công ty": đánh giá R&D chung của SPU.
// result: win · win_traffic · fail · testing · none (chưa có đánh giá) · test (mã test)
const WIN_TONE: Record<string, [string, string]> = {
  win: ["Win bán hàng", "ok"],
  win_traffic: ["Win traffic", "info"],
  fail: ["Chưa đạt", "bad"],
  testing: ["Đang test", "warn"],
  none: ["Chưa đánh giá", "mute"],
  test: ["SP test", "warn"],
};
const tone = (k: string) => WIN_TONE[k] ?? WIN_TONE.none;
const teamRes = (r: WinRow) => r[7] || r[2]; // chưa chấm được theo team (chưa chạy migration 076...) thì dùng kết quả công ty
export function WinTable({ rows }: { rows: WinRow[] }) {
  const cols: Col<WinRow>[] = [
    {
      h: "SPU",
      v: (r) => r[0],
      t: (r) => `${r[0]} ${r[1]}`,
      f: (r) => (
        <>
          {code(r[0])} <span className="nm">{r[1]}</span>
        </>
      ),
    },
    {
      h: "Win của team",
      v: (r) => teamRes(r),
      t: () => "Chấm bằng KPI Win, chỉ tính video và đơn của team trong kỳ",
      f: (r) => <Pill tone={tone(teamRes(r))[1]}>{tone(teamRes(r))[0]}</Pill>,
    },
    {
      h: "Kết quả công ty",
      v: (r) => r[2],
      t: () => "Đánh giá R&D chung của SPU (mọi team, mọi kênh)",
      f: (r) =>
        r[2] === "test" ? "–" : <span className="hint">{tone(r[2])[0]}</span>,
    },
    {
      h: "SL bán",
      n: true,
      v: (r) => r[3],
      f: (r) => (r[2] === "test" ? "–" : <b>{r[3]}</b>),
    },
    {
      h: "Video",
      n: true,
      v: (r) => r[4],
      f: (r) => (r[2] === "test" ? "–" : r[4]),
    },
    {
      h: "Lượt xem",
      n: true,
      v: (r) => r[5],
      f: (r) => (r[2] === "test" ? "–" : nf(r[5])),
    },
    {
      h: "Mới / cũ",
      v: (r) => r[6],
      f: (r) => (r[6] === "new" ? "Mới" : r[6] === "old" ? "Cũ" : "–"),
    },
  ];
  const filters: Filter<WinRow>[] = [
    { id: "all", label: "Tất cả", test: () => true },
    { id: "win", label: "Win bán hàng", test: (r) => teamRes(r) === "win" },
    {
      id: "win_traffic",
      label: "Win traffic",
      test: (r) => teamRes(r) === "win_traffic",
    },
    { id: "fail", label: "Chưa đạt", test: (r) => teamRes(r) === "fail" },
    {
      id: "testing",
      label: "Đang test",
      test: (r) => teamRes(r) === "testing",
    },
    { id: "test", label: "SP test", test: (r) => r[2] === "test" },
  ];
  return (
    <ListTable
      id="win"
      rows={rows}
      cols={cols}
      filters={filters}
      txt={(r) => `${r[0]} ${r[1]}`}
      size={10}
      col={5}
      dir={-1}
      ext={{ listen: "win" }}
    />
  );
}
