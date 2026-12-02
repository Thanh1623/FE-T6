# ADR — Next thin + Nest REST

Quyết định kiến trúc sau Phase 1–10 (2026-12). Chi tiết vận hành: [CUTOVER.md](CUTOVER.md).

## 1. Next thin, không SPA 32 trang

- **Chọn:** Next App Router = cookie shell + RSC. Đọc/ghi DB qua Nest (`nestOrLocal` / `viaNest`). `USE_NEST_ALL=1` → không `local*Page`, không `supabaseAdmin()` trên request.
- **Loại:** Vite + React Router (phương án C) — 32 trang, chưa cần SEO/SPA. Có thể làm sau khi REST ổn.
- **Giữ trên Next:** login/logout/`proxy.ts`, `changeOwnPassword`, `signOutEverywhere`, `POST /api/internal/revalidate`, TikTok OAuth redirect (ghi Nest).

## 2. Auth

- **Chọn:** Supabase Auth trên Next (cookie `@supabase/ssr`). Nest verify Bearer **hoặc** cookie `sb-*-auth-token` + `core.profiles`. Không Nest JWT, không Prisma/bcrypt.
- **Loại:** chuyển user sang bảng riêng.

## 3. Cache

- **Chọn:** RSC gọi Nest với `cache: "no-store"`. Nest shim `unstable_cache` = gọi thẳng `fn`; `revalidateTag` POST sang Next.
- **Không xóa** `unstable_cache` trong `src/lib`: bundle `@ncptsp/core` + rollback khi tắt ALL. Hot path ALL=1 không chạy các hàm đó.
- **Loại:** Redis/BullMQ ở Phase 10 (chưa có hàng đợi riêng; cron GitHub + `after()`/void trên Nest đủ).

## 4. Cron

- **Chọn:** GitHub Actions → Nest `WORKER_URL/api/cron/{sync,spu-summary,videos}`. Next `/api/cron/*` trả 410 khi `CRON_ON_WORKER=1`.
- **Loại:** Vercel `crons` (đã xóa khỏi `vercel.json`).

## 5. Secret

- Service role (`SUPABASE_SECRET_KEY`, `ORDERS_SUPABASE_SECRET_KEY`) **chỉ Nest** sau cutover.
- Next giữ anon key + Turnstile + TikTok OAuth app + `CRON_SECRET` (webhook).

## 6. Quan sát

- Nest: `GET /api/health`, `GET /api/health/ready`, log HTTP `method url status ms`, log cron, 5xx kèm path.
- Sản phẩm: `core.sync_runs`, `core.system_logs` (`/kpi?tab=log`), GitHub Actions, Supabase CPU.
- **Chưa** Sentry/pino — stdout host + bảng có sẵn. Thêm Sentry khi có DSN.

## Nợ có chủ ý

- `src/lib` vẫn trong repo Next (rollback + `pnpm sync:core`).
- `packages/ncptsp-core` vendor `dist` sang `BE_T6/packages/core`.
- SPA (C) chưa làm.
- CPU database: nâng gói Supabase nếu kẹt — không kỳ vọng Nest làm query nhanh hơn.
