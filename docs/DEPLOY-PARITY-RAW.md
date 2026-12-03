# So sánh production: ncptsp-raw vs Nest (ncptsp + BE_T6)

## Env bắt buộc (cùng Supabase / DB đã chạy migration 103–114, schema `fbtraffic`)

| Biến | Next (Vercel) | Nest (worker) |
|------|---------------|---------------|
| `DB_SCHEMA` | `fbtraffic` | `fbtraffic` |
| `USE_NEST_ALL` | `1` | *(không bắt buộc)* |
| `NEST_API_URL` | URL public Nest | — |
| `SUPABASE_SECRET_KEY` | **không** trên Next | **có** |
| `CORS_ORIGIN` | — | origin Next |

## Kiểm tra trước deploy

1. `pnpm run build:core && node packages/ncptsp-core/sync-to-be.mjs` (ncptsp)
2. `pnpm exec nest build` (BE_T6)
3. `pnpm test` + `pnpm build` (ncptsp)
4. Smoke: đăng nhập · `/` · `/qlhn` · `/rnd` · `/rnd/dashboard` · `/kpi?tab=log` · `/register`

## Parity nhanh (local, đã đăng nhập)

```bash
pnpm run phase7:parity   # QLHN + R&D modules
pnpm run spu:parity
pnpm run kpi:parity
```

Thêm `?check=2` trên URL trang để so Nest ↔ local (khi không `USE_NEST_ALL`).

## Khác biệt có chủ đích (không phải bug)

- Next không gọi `SUPABASE_SECRET_KEY` — mọi đọc DB qua Nest BFF.
- `page.tsx` thin: payload từ `nestOrLocal`, không copy nguyên raw.
- Mutations: `viaNest` / `viaNestPublic` thay server action trực tiếp DB.

## Nếu lỗi `USE_NEST_ALL: Next không dùng SUPABASE_SECRET_KEY`

Component/page RSC đang gọi `sb` trên Next — phải chuyển sang Nest (`nestOrLocal`) hoặc nhận data từ payload trang (pattern `shell`, `kpi.log`, `test-results`, `SpuAlerts.enrich`).