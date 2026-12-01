import "server-only";
import { buildWorkspace } from "@/lib/rnd-workspace";
import { WS_KEYS, wsKeysFor, type WsKey } from "@/lib/rnd-workspace-types";
import type { CurrentUser } from "@/lib/session";

export type PageQuery = Record<string, string>;

/** Page / `/api/rnd/workspace` payload. Grid writes stay on Next. */
export async function localRndWorkspacePage(user: CurrentUser, sp: PageQuery) {
  const asked = (sp.keys ?? "").split(",").filter(Boolean);
  const allowed = wsKeysFor(user.role);
  const keys = (asked.length ? allowed.filter((k) => asked.includes(k)) : [...allowed]) as WsKey[];
  const valid = keys.filter((k) => (WS_KEYS as readonly string[]).includes(k));
  return buildWorkspace(user, valid);
}
