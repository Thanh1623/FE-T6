import "server-only";
import { getRndOptions } from "@/lib/pipeline";
import { isRndEditor, type CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page payload for `/rnd/settings`. Option writes stay on Next. */
export async function localRndSettingsPage(user: CurrentUser, _sp: PageQuery) {
  const options = await getRndOptions();
  return { options, canEdit: isRndEditor(user) };
}
