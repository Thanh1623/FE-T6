import "server-only";
import { myQueue, type QueueEntry } from "@/lib/pipeline";
import { comparePage, nestOrLocal, nestTasksEnabled, nestThin, stableJson } from "@/lib/nest";
import type { CurrentUser } from "@/lib/session";

export type TaskQueueGroup = { title: string; items: QueueEntry[]; passive?: boolean };
export type TasksPayload = { groups: TaskQueueGroup[]; total: number };

export function tasksTotal(groups: TaskQueueGroup[]): number {
  return groups.reduce((n, g) => n + (g.passive ? 0 : g.items.length), 0);
}

export async function localTasks(user: CurrentUser): Promise<TasksPayload> {
  const groups = await myQueue(user);
  return { groups, total: tasksTotal(groups) };
}

export async function loadTasks(user: CurrentUser): Promise<TasksPayload> {
  return nestOrLocal(nestTasksEnabled(), "/tasks", () => localTasks(user));
}

export async function compareTasks(user: CurrentUser) {
  if (nestThin()) return { ok: true as const, via: "nest-all" };
  const local = await localTasks(user);
  const via = nestTasksEnabled() ? "nest-flag" : "local";
  const compared = await comparePage("/tasks", local, via);
  if (!compared.ok) return compared;
  return { ...compared, local: { total: local.total, groups: local.groups.length } };
}

export { stableJson };
