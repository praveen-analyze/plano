"use server";
import { getCurrentUser } from "@/lib/auth";
import { tasksCollection } from "@/lib/db";

export interface DeletedTaskNotice {
  id: string;
  title: string;
  actor: string;
  actorRole: string;
  assignee: string;
  deletedAt: string;
}
export interface DeletionActivity {
  items: DeletedTaskNotice[];
  total: number;
  error?: string;
}

export async function getDeletedTaskActivity(offset = 0): Promise<DeletionActivity> {
  const me = await getCurrentUser();
  if (!me || !["tl", "owner_manager"].includes(me.role)) {
    return { items: [], total: 0, error: "Only Team Leads and Managers can view deletion activity." };
  }
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) {
    return { items: [], total: 0, error: "Invalid activity page." };
  }
  try {
    const tasks = await tasksCollection();
    const filter = {
      team: me.team,
      deleted_at: { $type: "date" as const },
      "deletion.actor_role": { $in: me.role === "tl" ? ["worker"] : ["worker", "tl", "owner_manager"] },
    };
    const [docs, total] = await Promise.all([
      tasks.find(filter).sort({ deleted_at: -1, _id: -1 }).skip(offset).limit(20).toArray(),
      tasks.countDocuments(filter),
    ]);
    return {
      total,
      items: docs.map(t => ({
        id: t._id.toString(), title: t.title,
        actor: t.deletion!.actor_name, actorRole: t.deletion!.actor_role,
        assignee: t.deletion!.assignee_name, deletedAt: t.deleted_at!.toISOString(),
      })),
    };
  } catch {
    return { items: [], total: 0, error: "Could not load deleted tasks. Please try again." };
  }
}
