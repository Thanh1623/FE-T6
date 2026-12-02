# @ncptsp/core

Bundle logic từ `ncptsp/src/lib` cho **Nest worker + REST** (Phase 1–8; vendor `dist` sang `BE_T6/packages/core`).

```bash
node build.mjs && node build-auth.mjs && node build-spu-summary.mjs && node build-videos.mjs && node build-tasks.mjs && node build-pages.mjs
# → dist/sync-bundle.cjs, …, extra-pages-bundle.cjs, mut-bundle.cjs
pnpm run sync:core   # copy .cjs sang BE_T6/packages/core/dist
```

Shim Next/React/session trong `shim/` — không đổi quy tắc nghiệp vụ trong `src/lib`.