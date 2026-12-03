import { nestOrLocal, nestQueryPath, nestQlhnEnabled } from "@/lib/nest";
import { localQlhnLines } from "@/lib/qlhn-page";
import type { CurrentUser } from "@/lib/session";
import type { OrderLine } from "@/lib/team-report";
import { OrderListTable } from "./Lists";
import { nf } from "./Parts";

export default async function LinesPanel({
  user, qsp, qtyHint,
}: {
  user: CurrentUser;
  qsp: Record<string, string>;
  qtyHint: string;
}) {
  let rows: OrderLine[] = [];
  try {
    rows = await nestOrLocal(nestQlhnEnabled(), nestQueryPath("/qlhn/lines", qsp), () => localQlhnLines(user, qsp));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Không tải được DS đơn hàng.";
    return (
      <section className="card" id="d-lines">
        <div className="card-h"><h2>DS đơn hàng</h2></div>
        <p className="hint">{msg}</p>
      </section>
    );
  }
  return (
    <section className="card" id="d-lines">
      <div className="card-h"><h2>DS đơn hàng</h2><span className="hint">{nf(rows.length)} dòng · {qtyHint}</span></div>
      <OrderListTable rows={rows} />
      <div className="hint">Mỗi dòng là một SKU trong đơn, không tính đơn hủy. Số ngày xử lý = từ ngày đặt đến ngày giao; dòng chưa giao ghi số ngày đã chờ đến hôm nay. “Còn hàng, chưa giao”: kho đủ SKU này, hàng cấp cho đơn cũ trước. “Thiếu hàng”: kho không đủ. “Đang chế tác”: còn mã trung gian, chưa ra SPU thật.</div>
    </section>
  );
}
