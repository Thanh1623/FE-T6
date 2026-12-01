import Link from "next/link";
import OverviewView from "@/components/saobien/OverviewView";
import { requireUser } from "@/lib/session";
import { localSamplePushOverviewPage } from "@/lib/sample-push-overview-page";
import {
  asQuery, comparePage, nestGet, nestQueryPath, nestSamplePushOverviewEnabled, stableJson,
} from "@/lib/nest";

// Tổng quan giao mẫu cho Quản lý: mẫu nào giao cho team nào, team / kênh nào đã lên video, video nào Win, team nào bán được bao nhiêu
export default async function SamplePushOverviewPage({ searchParams }: PageProps<"/sample-push/overview">) {
  const user = await requireUser(["admin"]);
  const sp = await searchParams;
  const qsp = asQuery(sp as Record<string, unknown>);
  const nestPath = nestQueryPath("/sample-push/overview", qsp);
  const payload = nestSamplePushOverviewEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localSamplePushOverviewPage>>>(nestPath)
    : await localSamplePushOverviewPage(user, qsp);
  const parity = qsp.check !== "2" ? null : nestSamplePushOverviewEnabled()
    ? { ok: stableJson(await localSamplePushOverviewPage(user, qsp)) === stableJson(payload), via: "nest-flag" as const }
    : await comparePage(nestPath, payload, "local");
  const query = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]).toString();

  return (
    <div className="space-y-4">
      {parity && (
        <pre className={`overflow-auto rounded-lg p-3 text-xs ${parity.ok ? "bg-grid" : "bg-bad/10 text-bad"}`}>
          {JSON.stringify(parity, null, 2)}
        </pre>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-semibold">📊 Tổng quan giao mẫu</h1>
          <p className="max-w-3xl text-sm text-ink-2">
            Mẫu nào đã giao cho team nào · team và kênh nào đã lên video, kênh nào chưa · video nào Win (đạt KPI traffic riêng từng video) · mỗi team bán được bao nhiêu.
          </p>
        </div>
        <Link href="/sample-push" className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm hover:border-accent hover:text-accent">← Danh sách phiếu</Link>
      </div>
      <OverviewView data={payload.data} product={payload.product} channelFilter={payload.channelFilter} baseQuery={query} q={payload.q} teamSort={payload.teamSort} channelSort={payload.channelSort} />
    </div>
  );
}
