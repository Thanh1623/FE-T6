import { requireUser } from "@/lib/session";
import { localRndTestCodesPage } from "@/lib/rnd-test-codes-page";
import {
  asQuery, comparePage, nestGet, nestQueryPath, nestRndTestCodesEnabled, stableJson,
} from "@/lib/nest";
import TestCodesView from "./TestCodesView";

// Mã SPU test: Media / R&D / Quản lý cấp mã không trùng + danh sách mọi mã test (ai tạo, đã lên video chưa, kết quả)
export default async function TestCodesPage({ searchParams }: PageProps<"/rnd/test-codes">) {
  const user = await requireUser(["admin", "rnd", "media"]);
  const sp = await searchParams;
  const qsp = asQuery(sp as Record<string, unknown>);
  const path = nestQueryPath("/rnd/test-codes", qsp);
  const data = nestRndTestCodesEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localRndTestCodesPage>>>(path)
    : await localRndTestCodesPage(user, qsp);
  const parity = qsp.check !== "2" ? null : nestRndTestCodesEnabled()
    ? { ok: stableJson(await localRndTestCodesPage(user, qsp)) === stableJson(data), via: "nest-flag" as const }
    : await comparePage(path, data, "local");
  return (
    <>
      {parity && (
        <pre className={`overflow-auto rounded-lg p-3 text-xs ${parity.ok ? "bg-grid" : "bg-bad/10 text-bad"}`}>
          {JSON.stringify(parity, null, 2)}
        </pre>
      )}
      <TestCodesView rows={data.rows} next={data.next} sp={sp} userName={data.userName} canLink={data.canLink} />
    </>
  );
}
