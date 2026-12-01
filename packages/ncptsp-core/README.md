# @ncptsp/core

Bundle logic từ `ncptsp/src/lib` cho **Nest worker** (Phase 1–3; Phase 3.5 vendor `dist` sang `BE_T6/packages/core`).

```bash
node build.mjs && node build-auth.mjs && node build-spu-summary.mjs && node build-videos.mjs
# → dist/sync-bundle.cjs, sync-auth.cjs, spu-summary-bundle.cjs, videos-bundle.cjs
pnpm run sync:core   # copy .cjs sang BE_T6/packages/core/dist
```

Shim Next/React/session trong `shim/` — không đổi quy tắc nghiệp vụ trong `src/lib`.