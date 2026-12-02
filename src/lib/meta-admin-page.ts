import "server-only";
import { getLatestSyncLogs, type SyncLog } from "@/lib/data";
import { tokenStatuses, type TokenSource, type TokenStatus } from "@/lib/meta/token";
import { getTeams, type Team } from "@/lib/pipeline";
import type { CurrentUser } from "@/lib/session";
import { sb } from "@/lib/supabase/admin";

export type MetaAdminChannel = {
  id: string; platform: string; name: string;
  token_source?: TokenSource | null; last_seen_at?: string | null; team_id?: string | null;
};

export type MetaAdminPayload = {
  tokens: Array<Omit<TokenStatus, "expiresAt"> & { expiresAt: string | null }>;
  logs: SyncLog[];
  tokenChannelIds: string[];
  migrated: boolean;
  channels: MetaAdminChannel[];
  teams: Team[];
};

/** Admin Meta token panel on `/team?tab=connect`. */
export async function localMetaAdminPage(_user: CurrentUser): Promise<MetaAdminPayload> {
  const [tokens, logs, { data: tokenRows }, teams] = await Promise.all([
    tokenStatuses(), getLatestSyncLogs(), sb.social().rpc("channel_tokens"), getTeams(true),
  ]);
  let migrated = true;
  let channels: MetaAdminChannel[];
  const full = await sb.social().from("channels")
    .select("id, platform, name, token_source, last_seen_at, team_id").eq("is_active", true).order("platform").order("name");
  if (full.error) {
    migrated = false;
    const basic = await sb.social().from("channels").select("id, platform, name").eq("is_active", true).order("platform").order("name");
    if (basic.error) throw basic.error;
    channels = basic.data;
  } else channels = full.data as MetaAdminChannel[];
  return {
    tokens: tokens.map((t) => ({ ...t, expiresAt: t.expiresAt ? t.expiresAt.toISOString() : null })),
    logs,
    tokenChannelIds: ((tokenRows ?? []) as { channel_id: string }[]).map((t) => t.channel_id),
    migrated,
    channels,
    teams,
  };
}
