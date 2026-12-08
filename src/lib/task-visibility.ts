import { ObjectId, type Filter } from "mongodb";
import type { TaskDoc } from "@/lib/db";
import type { Profile } from "@/lib/types";

export function getTaskBoardFilter(
  me: Pick<Profile, "id" | "role" | "team">,
  showSelfAssigned: boolean
): Filter<TaskDoc> {
  const filter: Filter<TaskDoc> = { team: me.team, deleted_at: null };

  if (me.role === "worker") {
    const userId = new ObjectId(me.id);
    filter.$or = [{ assigned_to: userId }, { assigned_by: userId }];
  } else if (!showSelfAssigned) {
    filter.is_self_assigned = { $ne: true };
  }

  return filter;
}
