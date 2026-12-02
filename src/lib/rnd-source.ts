import "server-only";
import { logEvent } from "@/lib/rnd-flow";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

/** "Lấy source": log who took it, return http(s) URL. */
export async function takeRndSource(user: CurrentUser, productId: string): Promise<{ url: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(productId)) throw new Error("Mã sản phẩm không hợp lệ");
  const { data: p } = await sb.rnd().from("products").select("id, source_url").eq("id", productId).maybeSingle();
  const url = (p?.source_url as string | null)?.trim();
  if (!url || !/^https?:\/\//i.test(url)) throw new Error("Sản phẩm này chưa có link source");
  await logEvent(productId, user.id, "source_taken", { team: [null, user.team_id] });
  return { url };
}
