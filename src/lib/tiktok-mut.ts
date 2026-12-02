import "server-only";
import { TAG, bust } from "@/lib/cache-tags";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type TiktokSaveInput = {
  channelId: string;
  displayName: string;
  followerCount: number | null;
  teamId: string;
  openId: string;
  access: string;
  refresh: string;
  expiresIn: number;
  refreshExpiresIn: number;
  scope: string;
};

/** Persist TikTok channel + token after Next verified the OAuth cookie. */
export async function saveTiktokChannel(_user: CurrentUser, input: TiktokSaveInput): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const { data: existing } = await sb.social().from("channels").select("team_id").eq("id", input.channelId).maybeSingle();
  if (existing?.team_id && existing.team_id !== input.teamId) {
    return { ok: false, error: "Tài khoản TikTok này đang thuộc team khác" };
  }
  const { error: cErr } = await sb.social().from("channels").upsert({
    id: input.channelId, platform: "tiktok", name: input.displayName, followers_count: input.followerCount,
    team_id: input.teamId, is_active: true, token_source: "user", last_seen_at: new Date().toISOString(),
  });
  if (cErr) return { ok: false, error: cErr.message };
  const { error: tErr } = await sb.social().rpc("save_tiktok_token", {
    p_channel_id: input.channelId, p_open_id: input.openId, p_access: input.access, p_refresh: input.refresh,
    p_access_exp: new Date(Date.now() + input.expiresIn * 1000).toISOString(),
    p_refresh_exp: new Date(Date.now() + input.refreshExpiresIn * 1000).toISOString(), p_scope: input.scope,
  });
  if (tErr) return { ok: false, error: tErr.message };
  bust(TAG.channels);
  return { ok: true, name: input.displayName };
}
