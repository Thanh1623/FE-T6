import "server-only";
import { todayVN } from "@/lib/data";
import { canAssignHandoff, canSeeHandoff, canWorkHandoff, listHandoffs, type Handoff, type HandoffStatus } from "@/lib/handoff";
import { signImages } from "@/lib/rnd";
import { STAGE_LABELS, type Stage } from "@/lib/pipeline-constants";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type PageQuery = Record<string, string>;

type TabId = "unassigned" | HandoffStatus;
const TABS: TabId[] = ["unassigned", "pending", "received", "developing", "done", "returned"];
const tabOf = (h: Handoff): TabId => (h.status === "pending" && !h.team_id ? "unassigned" : h.status);

type Video = { id: string; channel_id: string; published_at: string; permalink_url: string | null; thumbnail_url: string | null; views: number; message: string | null };

/** Page payload for `/sample-push`. Assign / status writes stay on Next. */
export async function localSamplePushPage(user: CurrentUser, sp: PageQuery) {
  const current = (TABS.includes(sp.tab as TabId) ? sp.tab : "pending") as TabId;
  const all = (await listHandoffs()).filter((h) => canSeeHandoff(user, h));
  const list = all.filter((h) => tabOf(h) === current);
  const images = await signImages(list.map((h) => h.product?.image_paths[0]).filter(Boolean) as string[]);

  const [{ data: teamsRaw }, { data: chRaw }] = await Promise.all([
    sb.core().from("teams").select("id, name").eq("is_active", true).order("name"),
    sb.social().from("channels").select("id, name, team_id").eq("is_active", true),
  ]);
  const teams = (teamsRaw ?? []) as { id: string; name: string }[];
  const chName = Object.fromEntries((chRaw ?? []).map((c) => [c.id as string, c.name as string]));
  const chTeam = Object.fromEntries((chRaw ?? []).map((c) => [c.id as string, c.team_id as string | null]));

  const codes = [...new Set(list.filter((h) => h.status === "developing" || h.status === "done").map((h) => h.product?.code).filter(Boolean) as string[])];
  const videosOf: Record<string, Video[]> = {};
  if (codes.length) {
    const { data: posts } = await sb.social().from("posts")
      .select("id, channel_id, published_at, kind, product_codes, permalink_url, thumbnail_url, views, message").overlaps("product_codes", codes).in("kind", ["video", "reel"]).order("published_at", { ascending: false });
    for (const h of list) {
      if ((h.status !== "developing" && h.status !== "done") || !h.product?.code) continue;
      videosOf[h.id] = ((posts ?? []) as (Video & { product_codes: string[] })[]).filter((p) =>
        p.product_codes.includes(h.product!.code) && !!h.team_id && chTeam[p.channel_id] === h.team_id && p.published_at >= h.created_at);
    }
  }

  const canCreate = user.role === "admin" || user.role === "rnd";
  const open = new Set(all.filter((h) => h.status !== "returned").map((h) => h.product_id));
  let products: { id: string; label: string; teamId: string | null }[] = [];
  if (canCreate) {
    const { data } = await sb.rnd().from("products").select("id, st_code, code, name, stage, team_id").in("stage", ["p3", "p4", "p5", "p6"]).is("killed_at", null).order("created_at", { ascending: false });
    products = (data ?? []).filter((p) => !open.has(p.id as string) && canAssignHandoff(user, (p.team_id as string | null) ?? null))
      .map((p) => ({ id: p.id as string, teamId: (p.team_id as string | null) ?? null,
        label: `${p.st_code ?? p.code ?? "—"} · ${p.name} · ${STAGE_LABELS[p.stage as Stage]?.slice(0, 2) ?? ""}` }));
  }

  return {
    current,
    all,
    list,
    images,
    teams,
    chName,
    videosOf,
    products,
    canCreate,
    isAdmin: user.role === "admin",
    today: todayVN(),
    tabCounts: Object.fromEntries(TABS.map((t) => [t, all.filter((h) => tabOf(h) === t).length])) as Record<TabId, number>,
    flags: Object.fromEntries(list.map((h) => [h.id, {
      canAssign: canAssignHandoff(user, h.product?.team_id ?? null),
      canWork: canWorkHandoff(user, h.team_id),
    }])),
  };
}
