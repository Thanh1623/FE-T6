import "server-only";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type RndTabsPayload = {
  counts: Record<string, number>;
};

/** Tab counts for `/rnd` layout chrome. */
export async function localRndTabsPage(_user: CurrentUser): Promise<RndTabsPayload> {
  const head = { count: "exact" as const, head: true };
  const reached = (stages: string[]) => sb.rnd().from("products").select("*", head).in("stage", stages);
  const [col, ap, d, m, t, w, c] = await Promise.all([
    reached(["p0", "p1", "p2", "p3", "p4", "p5", "p6"]),
    reached(["p1", "p2", "p3", "p4", "p5", "p6"]),
    sb.rnd().from("design_tasks").select("*", head),
    reached(["p3", "p4", "p5", "p6"]),
    reached(["p4", "p5", "p6"]),
    reached(["p5", "p6"]),
    reached(["p6"]),
  ]);
  return {
    counts: {
      "/rnd": col.count ?? 0,
      "/rnd/approved": ap.count ?? 0,
      "/rnd/design-3d": d.count ?? 0,
      "/rnd/orders": 0,
      "/rnd/media": m.count ?? 0,
      "/rnd/traffic": t.count ?? 0,
      "/rnd/win": w.count ?? 0,
      "/rnd/commercial": c.count ?? 0,
    },
  };
}
