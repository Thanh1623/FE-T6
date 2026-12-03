// node scripts/test-action-result.mts
import assert from "node:assert/strict";
import { isNextNavigationError } from "../src/lib/action-result.ts";

assert.equal(isNextNavigationError({ message: "NEXT_REDIRECT" }), true);
assert.equal(isNextNavigationError({ digest: "NEXT_REDIRECT;replace;/login?error=pending" }), true);
assert.equal(isNextNavigationError(new Error("gate 503")), false);

console.log("✓ action-result: isNextNavigationError");