# Cutover Next thin + Nest REST

Checklist vận hành Phase 10. Không đổi KPI/Win/tag/pipeline. Một cron runner (Nest). Một REST surface.

## Trước khi cắt

- [ ] Staging: `USE_NEST_ALL=1` + `NEST_API_URL` trỏ Nest staging. Login, `/tasks`, `/spu`, `/qlhn`, `/rnd`, mutation (đổi KPI / gán Page), TikTok connect.
- [ ] `?check=2` khi ALL → `{ ok: true, via: "nest-all" }` (không so local). Parity script Phase 6–8 chỉ khi **tắt** ALL.
- [ ] GitHub Actions `sync` / `summary` / `videos` đã gọi `WORKER_URL` = Nest (Phase 3). `vercel.json` **không** có `crons`.
- [ ] Nest prod: `GET /api/health` → `{ status: "ok" }`; `GET /api/health/ready` → `{ status: "ok" }` (ping DB).
- [ ] CORS Nest `CORS_ORIGIN` gồm origin Next prod.
- [ ] Secret giống nhau: `CRON_SECRET` (GitHub + Nest + Vercel Next cho webhook).

## Env

**Nest (giữ service_role + mọi token ngoài)** — xem `BE_T6/.env.example`:

`CRON_SECRET`, `APP_URL` (Next, không `/` cuối), `WORKER_PUBLIC_URL` (Nest public), `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SECRET_KEY`, `ORDERS_*`, Meta, TikTok, Sales, Cloudinary, Turnstile.

**Next / Vercel** — xem `.env.example`:

| Giữ | Xóa sau khi ALL ổn |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `SUPABASE_SECRET_KEY` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | `ORDERS_SUPABASE_SECRET_KEY` |
| `NEST_API_URL`, `USE_NEST_ALL=1` | `FB_*`, `SALES_*`, `VIDEOS_API_URL`, `YOUTUBE_API_KEY`, `CLOUDINARY_URL` |
| `CRON_SECRET`, `CRON_ON_WORKER=1` | cờ `USE_NEST_*` lẻ (ALL đủ) |
| `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REDIRECT_URI` | |

GitHub: `WORKER_URL` = Nest (không `/` cuối), `CRON_SECRET`.

## Thứ tự deploy

1. Deploy Nest (env đầy đủ, `APP_URL` = Next hiện tại).
2. Deploy Next **chưa** xóa secret: `NEST_API_URL` + `USE_NEST_ALL=1` + `CRON_ON_WORKER=1`.
3. Smoke: login, 3 trang nặng, 1 mutation, `GET` Next `/api/cron/sync` → **410**.
4. `workflow_dispatch` sync một lần → 202; sidebar cập nhật (webhook revalidate).
5. Xóa `SUPABASE_SECRET_KEY` và `ORDERS_SUPABASE_SECRET_KEY` trên Vercel Next. Redeploy Next.
6. Không thêm lại `crons` vào `vercel.json`.

## Giám sát 2 tuần

| Nguồn | Xem gì | Lành | Hỏng |
|---|---|---|---|
| Nest stdout | `HTTP GET/POST … status ms`; `CronSync … chain=` | 4xx/2xx, cron có log mỗi lịch | 5xx dày, cron không log đúng giờ |
| `GET /api/health/ready` | `{ status: "ok" }` | 200 | 503 `db` — Postgres / secret |
| GitHub Actions | `sync`, `summary`, `videos` | xanh, HTTP 202/200 | fail secret / timeout / không 202 |
| `core.sync_runs` | job mới sau 06:07 / 18:07 VN | có dòng mới | không dòng / `status=error` |
| `/kpi?tab=log` (`core.system_logs`) | sync_all, refresh_summary | `ok` | lỗi lặp |
| Vercel Next | login, 5xx RSC | không 5xx hàng loạt | 5xx / "USE_NEST_ALL: không fallback" |
| Supabase dashboard | CPU / RAM | CPU không kẹt >80% kéo dài | **nâng gói** — chuyển Nest **không** làm DB nhanh hơn |

`unstable_cache` trên Next **không** còn trên hot path khi ALL=1 (`nestGet` = `cache: "no-store"`). Webhook `POST /api/internal/revalidate` giữ cho rollback. Không xóa `src/lib`.

## Rollback

1. Vercel Next: xóa `USE_NEST_ALL` (hoặc `=0`), **gắn lại** `SUPABASE_SECRET_KEY` + `ORDERS_SUPABASE_SECRET_KEY`, xóa `CRON_ON_WORKER` (hoặc `=0`). Redeploy.
2. GitHub: `WORKER_URL` = `https://ncptsp.vercel.app` (nếu cron phải về Next). Chạy tay `sync` → 202 từ Next.
3. Đừng để GitHub vẫn gọi Nest **và** Next cùng lúc (double sync).
4. Cache Next: `POST $APP_URL/api/internal/revalidate` Bearer `CRON_SECRET` `{"tags":["sync","spu-data"],"profile":"max"}`.

## Không làm

- Đổi quy tắc KPI / Win / hashtag / pipeline trong PR cutover.
- Bật lại Vercel `crons` khi GitHub còn chạy.
- Viết SPA / Vite (Phase 9 đã chốt Next thin).
