import { ObjectId } from "mongodb";
import { taskActivitiesCollection } from "@/lib/db";
import type { Profile, Team } from "@/lib/types";

/** Best-effort activity log insert — never blocks the mutating operation. */
export async function logTaskActivity(opts: {
  taskId: string;
  team: Team;
  actor: Pick<Profile, "id" | "name">;
  action: string;
  details?: string | null;
}) {
  try {
    if (!ObjectId.isValid(opts.taskId)) return;
    const coll = await taskActivitiesCollection();
    await coll.insertOne({
      task_id: new ObjectId(opts.taskId),
      team: opts.team,
      actor_id: new ObjectId(opts.actor.id),
      actor_name: opts.actor.name,
      action: opts.action,
      details: opts.details ? opts.details.slice(0, 500) : null,
      created_at: new Date(),
    });
  } catch {
    // Activity logging is supplementary — swallow failures (also keeps unit
    // test mocks that don't provide this collection from breaking flows).
  }
}
