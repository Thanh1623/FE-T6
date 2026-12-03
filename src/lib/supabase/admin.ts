import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Client dùng secret key: bỏ qua RLS, chỉ được import ở server. Dùng chung 1 client cho mỗi tiến trình.
let admin: SupabaseClient | null = null;
export function supabaseAdmin() {
  // Phase 8–9: Next with USE_NEST_ALL is a cookie shell — no service-role client.
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next không dùng SUPABASE_SECRET_KEY — gọi nhầm fallback");
  }
  admin ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
  return admin;
}

// Truy cập theo schema nghiệp vụ (DB v2 — xem supabase/migrations/011_v2_schema.sql):
//   sb.core()   profiles, settings, sync_runs
//   sb.social() channels, channel_daily, posts   (+ rpc channel_tokens, save_channel_token, channel_totals)
//   sb.sales()  catalog, daily_sales             (+ rpc code_sales, code_sales_by_channel, page_sales, product_report)
//   sb.rnd()    products, product_events, goals, kpi_templates, test_sessions, evaluations, decisions,
//               current_decisions (view), handoffs, handoff_events
// Biến DB_SCHEMA (vd "fbtraffic") bật chế độ MỘT schema (migration 113): cả bốn hàm dưới đây trỏ về schema đó. Không đặt = bốn schema cũ (core / social / sales / rnd).
export const schemaOf = (legacy: string) => process.env.DB_SCHEMA?.trim() || legacy;
export const sb = {
  core: () => supabaseAdmin().schema(schemaOf("core")),
  social: () => supabaseAdmin().schema(schemaOf("social")),
  sales: () => supabaseAdmin().schema(schemaOf("sales")),
  rnd: () => supabaseAdmin().schema(schemaOf("rnd")),
};

// Client đọc hệ thống đơn hàng Qlydonhang (project Supabase khác), chỉ gọi RPC đọc.
export function supabaseOrders() {
  if (process.env.USE_NEST_ALL === "1" && process.env.NCPTSP_WORKER !== "1") {
    throw new Error("USE_NEST_ALL: Next không dùng ORDERS_SUPABASE_SECRET_KEY — gọi nhầm fallback");
  }
  return createClient(process.env.ORDERS_SUPABASE_URL!, process.env.ORDERS_SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
}

// Phân trang: xem lib/paging.ts (fetchAll = OFFSET song song cho bảng nhỏ; fetchAllByKey = theo khoá cho bảng lớn)
export { fetchAll, fetchAllByKey } from "@/lib/paging";