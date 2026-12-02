// Phase 9: node scripts/test-nest-thin.mts
import assert from "node:assert/strict";
import { nestAllFromEnv, thinPageParity } from "../src/lib/nest-thin.ts";

assert.equal(nestAllFromEnv("1", "http://localhost:3001"), true);
assert.equal(nestAllFromEnv("1", ""), false);
assert.equal(nestAllFromEnv("1", null), false);
assert.equal(nestAllFromEnv(undefined, "http://localhost:3001"), false);

assert.equal(thinPageParity("1", true), null);
assert.equal(thinPageParity(undefined, true), null);
assert.deepEqual(thinPageParity("2", true), { ok: true, via: "nest-all" });
assert.equal(thinPageParity("2", false), undefined);

console.log("✓ nest-thin: ALL cần URL; check=2 khi thin bỏ so local");
