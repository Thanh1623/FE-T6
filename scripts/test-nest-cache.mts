// Nest unstable_cache shim must key by args (Dashboard S2 vs /spu Win Traffic lệch 0 vs 3, 05/12/2026)
import assert from "node:assert/strict";
import { unstable_cache } from "../packages/ncptsp-core/shim/next-cache.ts";

let n = 0;
const doubled = unstable_cache(async (x: number) => { n += 1; return x * 2; }, ["t", "args"], { revalidate: 60 });

assert.equal(await doubled(1), 2);
assert.equal(await doubled(1), 2);
assert.equal(n, 1, "cùng args thì trúng đệm");
assert.equal(await doubled(2), 4);
assert.equal(n, 2, "khác args thì không tái sử dụng kết quả cũ");

let boom = 0;
const fails = unstable_cache(async (x: number) => { boom += 1; throw new Error(`fail ${x}`); }, ["t", "err"], { revalidate: 60 });
await assert.rejects(() => fails(1), /fail 1/);
await assert.rejects(() => fails(1), /fail 1/);
assert.equal(boom, 2, "lỗi không bị lưu đệm");

console.log("✓ nest-cache: khóa gồm args; lỗi không đệm");
