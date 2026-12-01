import "server-only";
import { myQueue, type QueueEntry } from "@/lib/pipeline";
import { nestApiUrl, nestGet, nestTasksEnabled } from "@/lib/nest";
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
  if (nestTasksEnabled()) return nestGet<TasksPayload>("/tasks");
  return localTasks(user);
}

export async function compareTasks(user: CurrentUser) {
  const local = await localTasks(user);
  if (!nestApiUrl()) {
    return { ok: false as const, via: nestTasksEnabled() ? "nest-flag" : "local", error: "Thiếu NEST_API_URL" };
  }
  try {
    const remote = await nestGet<TasksPayload>("/tasks");
    const ok = stableJson(local) === stableJson(remote);
    return {
      ok,
      via: nestTasksEnabled() ? "nest-flag" : "local",
      local: { total: local.total, groups: local.groups.length },
      nest: { total: remote.total, groups: remote.groups.length },
    };
  } catch (e) {
    return { ok: false as const, via: nestTasksEnabled() ? "nest-flag" : "local", error: e instanceof Error ? e.message : String(e) };
  }
}

/** Stable JSON for Nest ↔ `myQueue` parity (`/tasks?check=1`). */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)));
    }
    return v;
  });
}
