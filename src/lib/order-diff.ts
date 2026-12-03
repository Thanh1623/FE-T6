// So file đơn hàng sắp nhập với dòng đang có trong database để KHÔNG ghi lại đơn không đổi. Kiểm thử: scripts/test-load.mts.
// So theo CẢ ĐƠN, không theo dòng: nhiều hàm (079, 092–108) coi dòng có updated_at cũ hơn dòng khác cùng đơn là "dòng đã bị bỏ",
// nên một đơn chỉ được bỏ qua khi MỌI dòng giống hệt, đủ đúng số dòng và mọi dòng đang cùng một updated_at; khác bất kỳ điểm nào → ghi lại cả đơn như cũ.
export type OrderRow = Record<string, unknown> & { order_id: string; sku: string; seq: number };

const TIME_COLS = new Set(["ordered_at", "delivered_at"]);
const NUM_COLS = new Set(["qty", "price", "seq"]);
function same(col: string, a: unknown, b: unknown) {
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
  if (TIME_COLS.has(col)) return Date.parse(String(a)) === Date.parse(String(b));   // khác cách viết múi giờ vẫn là một thời điểm
  if (NUM_COLS.has(col)) return Number(a) === Number(b);
  return a === b;
}

/** incoming: dòng sẽ ghi (chỉ các cột thật sự ghi). existing: dòng đang có (cùng các cột + updated_at). Trả về mã các đơn KHÔNG đổi. */
export function unchangedOrders(incoming: OrderRow[], existing: (OrderRow & { updated_at: string })[]): Set<string> {
  const group = <R extends OrderRow>(rows: R[]) => {
    const m = new Map<string, R[]>();
    for (const r of rows) (m.get(r.order_id) ?? m.set(r.order_id, []).get(r.order_id)!).push(r);
    return m;
  };
  const have = group(existing), out = new Set<string>();
  for (const [id, rows] of group(incoming)) {
    const old = have.get(id);
    if (!old || old.length !== rows.length || old.some((r) => r.updated_at !== old[0].updated_at)) continue;
    const byKey = new Map(old.map((r) => [`${r.sku}\u0000${r.seq}`, r]));
    if (rows.every((r) => { const o = byKey.get(`${r.sku}\u0000${r.seq}`); return !!o && Object.keys(r).every((c) => same(c, r[c], o[c])); })) out.add(id);
  }
  return out;
}
