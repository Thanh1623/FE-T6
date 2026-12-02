/** Phase 9 thin runtime helpers — no Next/server-only so scripts can assert them. */

export function nestAllFromEnv(all: string | undefined, apiUrl: string | null | undefined): boolean {
  return all === "1" && !!apiUrl;
}

export type ThinParity = { ok: boolean; via: string; error?: string };

/** `null` = not `?check=2`. Object = skip local. `undefined` = compare with local. */
export function thinPageParity(check: string | undefined, thin: boolean): ThinParity | null | undefined {
  if (check !== "2") return null;
  if (thin) return { ok: true, via: "nest-all" };
  return undefined;
}
