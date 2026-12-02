import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FILES = [
  "sync-bundle.cjs",
  "sync-auth.cjs",
  "spu-summary-bundle.cjs",
  "videos-bundle.cjs",
  "tasks-bundle.cjs",
  "spu-bundle.cjs",
  "kpi-bundle.cjs",
  "team-bundle.cjs",
  "qlhn-bundle.cjs",
  "rnd-bundle.cjs",
  "rnd-library-bundle.cjs",
  "sample-push-bundle.cjs",
  "extra-pages-bundle.cjs",
  "mut-bundle.cjs",
];

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDist = path.join(here, "dist");
const destDir = process.env.NCPTSP_BE_CORE
  ? path.join(process.env.NCPTSP_BE_CORE, "dist")
  : path.resolve(here, "../../../../BE_T6/packages/core/dist");

if (!existsSync(path.dirname(destDir))) {
  console.log("sync-to-be: bỏ qua — không thấy", path.dirname(destDir));
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });
for (const f of FILES) {
  const src = path.join(srcDist, f);
  if (!existsSync(src)) {
    console.error("Thiếu", src, "— chạy pnpm run build:core trước");
    process.exit(1);
  }
  cpSync(src, path.join(destDir, f));
}
const nm = path.resolve(destDir, "../../../node_modules/@ncptsp/core/dist");
if (existsSync(path.dirname(nm))) {
  mkdirSync(nm, { recursive: true });
  for (const f of FILES) {
    cpSync(path.join(destDir, f), path.join(nm, f));
  }
}
console.log("sync-to-be: copied →", destDir);
