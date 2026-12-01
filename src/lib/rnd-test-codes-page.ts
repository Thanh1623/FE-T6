import "server-only";
import { isRndEditor, type CurrentUser } from "@/lib/session";
import { listTestCodes, peekNextCodes } from "@/lib/test-codes";

export type PageQuery = Record<string, string>;

/** Page payload for `/rnd/test-codes`. Create stays on Next. */
export async function localRndTestCodesPage(user: CurrentUser, _sp: PageQuery) {
  const [rows, next] = await Promise.all([listTestCodes(), peekNextCodes()]);
  return {
    rows,
    next,
    userName: user.full_name,
    canLink: isRndEditor(user) || user.role === "media",
  };
}
