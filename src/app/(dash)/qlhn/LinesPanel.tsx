import { nestOrLocal, nestQlhnEnabled, nestQueryPath } from "@/lib/nest";
import { localQlhnLinesView } from "@/lib/qlhn-page";
import type { CurrentUser } from "@/lib/session";
import { OrderListTable } from "./Lists";
import { nf } from "./Parts";

export default async function LinesPanel({
  user,
  qsp,
  qtyHint,
}: {
  user: CurrentUser;
  qsp: Record<string, string>;
  qtyHint: string;
}) {
  let view = {
    rows: [] as Awaited<ReturnType<typeof localQlhnLinesView>>["rows"],
    staff: {} as Record<string, string>,
    exportName: "DS-don-hang",
  };
  try {
    view = await nestOrLocal(
      nestQlhnEnabled(),
      nestQueryPath("/qlhn/lines", qsp),
      () => localQlhnLinesView(user, qsp),
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Không tải được DS đơn hàng.";
    return (
      <section className="card" id="d-lines">
        <div className="card-h">
          <h2>DS đơn hàng</h2>
        </div>
        <p className="hint">{msg}</p>
      </section>
    );
  }
  return (
    <section className="card" id="d-lines">
      <div className="card-h">
        <h2>DS đơn hàng</h2>
        <span className="hint">
          {nf(view?.rows?.length)} dòng · {qtyHint}
        </span>
      </div>
      <OrderListTable
        rows={view.rows ?? []}
        staff={view.staff ?? {}}
        exportName={view.exportName ?? "DS-don-hang"}
      />
      <div className="hint">
        Mỗi dòng là một SKU trong đơn, không tính đơn hủy. Số ngày xử lý = từ
        ngày đặt đến ngày giao; dòng chưa giao ghi số ngày đã chờ đến hôm nay.
        “Còn hàng, chưa giao”: kho đủ SKU này, hàng cấp cho đơn cũ trước. “Thiếu
        hàng”: kho không đủ. “Đang chế tác”: còn mã trung gian, chưa ra SPU
        thật.
      </div>
    </section>
  );
}
