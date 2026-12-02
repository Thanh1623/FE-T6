/** ponytail: Nest/worker — TTL cache in-memory (Next dùng unstable_cache thật). revalidateTag → Next webhook. */

type Slot = { exp: number; p: Promise<unknown> };
const slots = new Map<string, Slot>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function unstable_cache<T extends (...args: any[]) => any>(fn: T, keyParts?: string[], opts?: unknown): T {
  const revalidate = typeof opts === "object" && opts && "revalidate" in opts
    ? Number((opts as { revalidate?: number }).revalidate) || 60
    : 60;
  const key = keyParts?.join("\0") || `fn:${fn.name || "anon"}`;

  return (async (...args: unknown[]) => {
    const now = Date.now();
    const hit = slots.get(key);
    if (hit && now < hit.exp) return hit.p;
    const p = Promise.resolve(fn(...args)).catch((e) => {
      slots.delete(key);
      throw e;
    });
    slots.set(key, { exp: now + revalidate * 1000, p });
    // ponytail: cap 400 slots — Nest RAM; drop expired then oldest
    if (slots.size > 400) {
      for (const [k, v] of slots) {
        if (now >= v.exp) slots.delete(k);
      }
      while (slots.size > 400) {
        const k = slots.keys().next().value;
        if (k === undefined) break;
        slots.delete(k);
      }
    }
    return p;
  }) as T;
}

export function revalidateTag(tag: string, profile?: string | { expire?: number }): void {
  const base = process.env.APP_URL?.replace(/\/$/, "");
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) return;
  void fetch(`${base}/api/internal/revalidate`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ tags: [tag], profile: profile ?? { expire: 0 } }),
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => console.error("revalidate webhook lỗi", tag, e));
}

export function revalidatePath(_path: string, _type?: string): void {
  /* no-op ngoài Next */
}
