import * as esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esbuildAliases } from "./build-aliases.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

for (const name of ["spu", "kpi", "team", "qlhn", "rnd", "rnd-library", "sample-push", "extra-pages", "mut"]) {
  await esbuild.build({
    entryPoints: [path.join(here, `entries/${name}.handlers.ts`)],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile: path.join(here, `dist/${name}-bundle.cjs`),
    target: "node20",
    sourcemap: true,
    logLevel: "info",
    packages: "external",
    alias: esbuildAliases,
  });
  console.log(`ncptsp-core: ${name} OK → dist/${name}-bundle.cjs`);
}
