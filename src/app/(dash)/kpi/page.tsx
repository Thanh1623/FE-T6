import Link from "next/link";
import KpiCard, { WindowForm } from "@/components/kpi/KpiCard";
import CriteriaCard from "@/components/kpi/CriteriaCard";
import StockRulesForm from "@/components/kpi/StockRulesForm";
import WinRulesForm from "@/components/kpi/WinRulesForm";
import CommercialRulesForm from "@/components/kpi/CommercialRulesForm";
import ProductImageImport from "@/components/kpi/ProductImageImport";
import ReceiptImport from "@/components/kpi/ReceiptImport";
import VideoBuildPanel from "@/components/kpi/VideoBuildPanel";
import DataFreshness from "@/components/kpi/DataFreshness";
import VideoSyncPanel from "@/components/kpi/VideoSyncPanel";
import YouTubePanel from "@/components/kpi/YouTubePanel";
import { youtubeConfigured } from "@/lib/youtube/api";
import SystemLog from "@/components/kpi/SystemLog";
import ResultBadge from "@/components/rnd/ResultBadge";
import { requireUser } from "@/lib/session";
import { KPI_TABS, localKpiPage } from "@/lib/kpi-page";
import {
  asQuery, comparePage, nestGet, nestKpiEnabled, nestQueryPath, stableJson,
} from "@/lib/nest";
import type { AutoResult } from "@/lib/eval/rules";

// Một mục cài đặt: thẻ có đầu (tên + mô tả ngắn) và thân; mọi mục dùng chung kiểu này cho gọn và đồng nhất
function Section({ title, hint, children, flush }: { title: string; hint?: React.ReactNode; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line bg-grid/40 px-5 py-3">
        <h2 className="text-sm font-semibold text-ink-1">{title}</h2>
        {hint && <span className="text-xs text-ink-muted">{hint}</span>}
      </div>
      <div className={flush ? "" : "px-5 py-4"}>{children}</div>
    </section>
  );
}

const TABS = KPI_TABS;

// Cài đặt KPI đánh giá Win. Mọi mã sản phẩm có video gắn hashtag được hệ thống tự chấm theo 2 bộ KPI mặc định:
//   đạt KPI Bán hàng → WIN · chỉ đạt KPI Traffic → WIN TRAFFIC · hết cửa sổ test mà chưa đạt → FAIL
// Server action nhập file (tồn kho / ảnh sản phẩm…) ghi vài chục nghìn dòng: cho chạy tối đa 60 giây (mặc định 10 giây của gói thấp có thể không đủ)
export const maxDuration = 300;

export default async function KpiPage({ searchParams }: PageProps<"/kpi">) {
  const user = await requireUser(["admin", "rnd"]);
  const sp = await searchParams;
  const qsp = asQuery(sp as Record<string, unknown>);
  const path = nestQueryPath("/kpi", qsp);
  const data = nestKpiEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localKpiPage>>>(path)
    : await localKpiPage(user, qsp);
  const parity = qsp.check !== "2" ? null : nestKpiEnabled()
    ? { ok: stableJson(await localKpiPage(user, qsp)) === stableJson(data), via: "nest-flag" as const }
    : await comparePage(path, data, "local");
  const { isAdmin, tab, templates, windowDays, evalCounts: counts, spuRules, spuCustom: custom, winCustom, commercialRules, commercialCustom, fresh, noImage, images, splits, receipts, youtube: ytRows, log } = data;
  const tabs = TABS.filter((x) => x.id !== "log" || isAdmin);
  const defaultOf = (goal: string) => templates.find((t) => t.goal_code === goal && t.is_default && t.is_active) ?? null;
  const order: AutoResult[] = ["win", "win_traffic", "testing", "fail"];
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Cài đặt</h1>
          <p className="mt-1 text-sm text-ink-2">{isAdmin ? "Dữ liệu nguồn, quy tắc Win và phân loại SPU." : "Điều kiện hiện hành. Chỉ Quản lý được sửa."}</p>
        </div>
        <WindowForm days={windowDays} canEdit={isAdmin} />
      </header>

      {parity && (
        <pre className={`overflow-auto rounded-lg p-3 text-xs ${parity.ok ? "bg-grid" : "bg-bad/10 text-bad"}`}>
          {JSON.stringify(parity, null, 2)}
        </pre>
      )}

      {/* Chọn nhóm cài đặt */}
      <nav aria-label="Nhóm cài đặt" className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((x) => {
          const on = x.id === tab;
          return (
            <Link key={x.id} href={x.id === "data" ? "/kpi" : `/kpi?tab=${x.id}`} aria-current={on ? "page" : undefined} title={x.desc}
              className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${on ? "border-accent text-accent" : "border-transparent text-ink-2 hover:text-ink-1"}`}>
              {x.label}
            </Link>
          );
        })}
      </nav>

      {tab === "data" && (
        <div className="flex flex-col gap-5">
          <Section title="Độ mới của dữ liệu" hint="Nhập ở các mục bên dưới và ở trang Theo dõi đẩy hàng">
            <DataFreshness items={[fresh.stock, fresh.orders, fresh.receipts, fresh.videos, fresh.images]}
              extra={{ images: noImage ? `${noImage.toLocaleString("vi-VN")} SPU còn hàng chưa có ảnh — nên cập nhật file sản phẩm` : null }} />
          </Section>
          <Section title="Ảnh sản phẩm" hint="Hiện ở Theo dõi đẩy hàng, Dashboard và Bài đăng">
            <ProductImageImport count={images.count} updatedAt={images.updatedAt} splits={splits} />
          </Section>
          <div className="grid gap-5 xl:grid-cols-2">
            <Section title="Video từ API" hint="Nguồn số video, lượt xem">
              <VideoSyncPanel lastAt={fresh.videos.lastAt} lastMessage={fresh.videoMessage} />
            </Section>
            <Section title="Kênh YouTube" hint="Video công khai qua YouTube Data API">
              <YouTubePanel configured={youtubeConfigured()} channels={ytRows} />
            </Section>
            <Section title="Đơn nhập hàng" hint="Tính cột “Thời gian tồn”">
              <ReceiptImport count={receipts.count} lastAt={fresh.receipts.lastAt}
                from={receipts.from} to={receipts.to} />
            </Section>
          </div>
          {isAdmin && (
            <Section title="Bảng tổng hợp video (SQL)" hint="Nguồn video của bảng tổng hợp SPU">
              <VideoBuildPanel />
            </Section>
          )}
        </div>
      )}

      {tab === "win" && (
        <div className="flex flex-col gap-5">
          {/* Kết quả hiện tại */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {order.map((r) => (
              <div key={r} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5">
                <ResultBadge result={r} size="xs" />
                <span className="text-3xl font-bold leading-none tabular-nums">{(counts[r] ?? 0).toLocaleString("vi-VN")}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink-1">Điều kiện đạt (mã test)</h2>
              <span className="text-xs text-ink-muted">Tự chấm Win cho mã test — Báo cáo test mẫu</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              <KpiCard goal="traffic" title="👁 Traffic" wins="WIN TRAFFIC" tone="--res-wt" tpl={defaultOf("traffic")} canEdit={isAdmin} windowDays={windowDays} />
              <KpiCard goal="sales" title="💰 Bán hàng" wins="WIN" tone="--res-win" tpl={defaultOf("sales")} canEdit={isAdmin} windowDays={windowDays} />
              <CriteriaCard rules={spuRules.video.rules} match={spuRules.video.match} canEdit={isAdmin} custom={custom} />
            </div>
          </div>
          <Section title="Quy tắc Win" hint="Dùng chung: Dashboard S2–S4 và nút Win / Ngôi sao ở Theo dõi đẩy hàng">
            <WinRulesForm rules={spuRules.win} canEdit={isAdmin} custom={winCustom} />
          </Section>
        </div>
      )}

      {tab === "log" && (
        <Section title="Nhật ký hệ thống" hint="Nhập file, đồng bộ, đổi cài đặt · tự xoá sau 180 ngày">
          {log && <SystemLog log={log} />}
        </Section>
      )}

      {tab === "classify" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <Section title="Phân loại bán" hint="Theo SL bán 30 ngày">
            <StockRulesForm rules={spuRules} canEdit={isAdmin} custom={custom} />
          </Section>
          <Section title="Đánh giá thương mại hoá" hint="Chỉ áp dụng cho mẫu mới trong quy trình R&D">
            <CommercialRulesForm rules={commercialRules} canEdit={isAdmin} custom={commercialCustom} />
          </Section>
        </div>
      )}
    </div>
  );
}
