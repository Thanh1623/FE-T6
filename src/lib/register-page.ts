import "server-only";
import { getTeams, type Team } from "@/lib/pipeline";

export type RegisterTeamsPayload = { teams: Pick<Team, "id" | "name">[] };

/** Public team list for `/register`. */
export async function localRegisterTeams(): Promise<RegisterTeamsPayload> {
  const teams = await getTeams(true);
  return { teams: teams.map((t) => ({ id: t.id, name: t.name })) };
}
