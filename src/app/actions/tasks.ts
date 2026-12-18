"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { profilesCollection, tasksCollection, type TaskDoc } from "@/lib/db";
import type { Priority, Profile, RecurringCadence, TaskStatus } from "@/lib/types";
import type { WithId } from "mongodb";
import { logTaskActivity } from "@/lib/task-activity";
import { nextRecurringDue } from "@/lib/ai-insights";

const VALID_STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const VALID_PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
const MAX_TITLE_LENGTH = 200;
const MAX_NOTE_LENGTH = 500;
const MAX_LINKS = 10;
const MAX_LINK_LENGTH = 500;
const MAX_ESTIMATE_MINUTES = 60 * 24 * 30; // 30 days

function parseEstimatedMinutes(formData: FormData): number | null {
  const rawMinutes = String(formData.get("estimated_minutes") || "").trim();
  if (rawMinutes) {
    const parsed = Number(rawMinutes);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(Math.round(parsed), MAX_ESTIMATE_MINUTES);
    }
  }

  const rawAmount = String(formData.get("estimate_value") || "").trim();
  const unit = String(formData.get("estimate_unit") || "hours");
  if (!rawAmount) return null;

  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const minutes = unit === "minutes" ? Math.round(amount) : Math.round(amount * 60);
  if (minutes <= 0) return null;
  return Math.min(minutes, MAX_ESTIMATE_MINUTES);
}

function normalizeLinks(rawLinks: string[]): { links: string[]; error?: string } {
  const cleaned: string[] = [];
  for (const raw of rawLinks.slice(0, MAX_LINKS)) {
    const trimmed = raw.trim().slice(0, MAX_LINK_LENGTH);
    if (!trimmed) continue;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { links: [], error: `Invalid link protocol: ${trimmed}` };
      }
      cleaned.push(url.toString());
    } catch {
      return { links: [], error: `Please enter a valid URL (e.g. https://example.com): ${trimmed}` };
    }
  }
  return { links: cleaned };
}

export async function authorizeTaskEdit(
  me: Profile,
  task: WithId<TaskDoc>
): Promise<string | null> {
  if (me.role === "worker") {
    if (!task.assigned_to || task.assigned_to.toString() !== me.id) {
      return "You can only update tasks assigned to you.";
    }
    return null;
  }

  if (me.role === "tl" && task.is_self_assigned && task.assigned_to) {
    const profiles = await profilesCollection();
    const assignee = await profiles.findOne({ _id: task.assigned_to });
    if (assignee?.role === "worker") {
      return "Only the worker or an Owner/Manager can update a self-assigned task.";
    }
    if (assignee?.role === "tl") {
      return "Only an Owner/Manager can update a Team Lead's self-assigned task.";
    }
  }

  return null;
}

export async function createTask(formData: FormData) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (me.role === "admin") return { error: "Admins don't have a task board." };

  const title = String(formData.get("title") || "").trim().slice(0, MAX_TITLE_LENGTH);
  const dueDate = String(formData.get("due_date") || "") || null;
  const estimatedMinutes = parseEstimatedMinutes(formData);
  const priorityInput = String(formData.get("priority") || "medium");
  const priority: Priority = VALID_PRIORITIES.includes(priorityInput as Priority)
    ? (priorityInput as Priority)
    : "medium";
  let assignedTo = String(formData.get("assigned_to") || me.id);

  // Workers can only self-assign unless their specific profile grants can_assign_others.
  if (me.role === "worker" && !me.can_assign_others) {
    assignedTo = me.id;
  }

  if (!title) return { error: "Task name is required." };
  if (!ObjectId.isValid(assignedTo)) return { error: "Invalid assignee." };

  const profiles = await profilesCollection();
  const assignee = await profiles.findOne({ _id: new ObjectId(assignedTo) });
  if (!assignee || assignee.team !== me.team) {
    return { error: "Invalid assignee." };
  }
  if (assignee.role === "admin") {
    return { error: "Tasks can't be assigned to an Admin account." };
  }
  // Delegation only flows sideways or down: an employee can hand work to peers, never up.
  if (me.role === "worker" && assignee.role !== "worker") {
    return { error: "Employees can only assign tasks to themselves or other employees." };
  }

  const isSelfAssigned = assignedTo === me.id;

  // Extended fields (all optional / backward-compatible).
  const description = String(formData.get("description") || "").trim().slice(0, 2000) || null;
  const labels = String(formData.get("labels") || "")
    .split(",")
    .map((l) => l.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 5);
  const checklist = String(formData.get("checklist") || "")
    .split("\n")
    .map((l) => l.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 20)
    .map((title) => ({ id: crypto.randomUUID(), title, done: false }));
  const recurringRaw = String(formData.get("recurring") || "");
  const recurring: RecurringCadence | null =
    recurringRaw === "daily" || recurringRaw === "weekly" || recurringRaw === "monthly" ? recurringRaw : null;
  const dependencyIds = formData
    .getAll("dependencies")
    .flatMap((v) => String(v).split(","))
    .map((s) => s.trim())
    .filter((s) => ObjectId.isValid(s))
    .slice(0, 10);

  const tasks = await tasksCollection();
  if (dependencyIds.length) {
    const depCount = await tasks.countDocuments({
      _id: { $in: dependencyIds.map((id) => new ObjectId(id)) },
      team: me.team,
      deleted_at: null,
    });
    if (depCount !== dependencyIds.length) return { error: "One or more dependency tasks were not found." };
  }

  const now = new Date();
  const inserted = await tasks.insertOne({
    title,
    team: me.team,
    assigned_to: new ObjectId(assignedTo),
    assigned_by: new ObjectId(me.id),
    is_self_assigned: isSelfAssigned,
    priority,
    due_date: dueDate,
    estimated_minutes: estimatedMinutes,
    completion_links: [],
    completion_note: null,
    status: "todo",
    created_at: now,
    completed_at: null,
    description,
    labels,
    checklist,
    dependencies: dependencyIds.map((id) => new ObjectId(id)),
    recurring,
    updated_at: now,
  });

  await logTaskActivity({
    taskId: inserted.insertedId.toString(),
    team: me.team,
    actor: me,
    action: "created",
    details: isSelfAssigned ? "Self-assigned" : `Assigned to ${assignee.name}`,
  });

  revalidatePath("/dashboard");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function updateTaskStatus(taskId: string, status: TaskStatus) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (me.role === "admin") return { error: "Admins don't have a task board." };
  if (!ObjectId.isValid(taskId)) return { error: "Invalid task." };
  if (!VALID_STATUSES.includes(status)) return { error: "Invalid status." };

  const tasks = await tasksCollection();
  const task = await tasks.findOne({ _id: new ObjectId(taskId), deleted_at: null });
  if (!task || task.team !== me.team) return { error: "Task not found." };

  const authError = await authorizeTaskEdit(me, task);
  if (authError) return { error: authError };

  const prevStatus = task.status;
  const completedAt = status === "done" ? task.completed_at ?? new Date() : null;

  const result = await tasks.updateOne(
    { _id: task._id, deleted_at: null },
    { $set: { status, completed_at: completedAt, updated_at: new Date() } }
  );
  if (!result.matchedCount) return { error: "This task has been deleted." };

  await logTaskActivity({
    taskId: task._id.toString(),
    team: me.team,
    actor: me,
    action: "status_changed",
    details: `${prevStatus} → ${status}`,
  });

  // Recurring spawn: completing a recurring task schedules the next occurrence.
  if (status === "done" && prevStatus !== "done" && task.recurring) {
    const nextDue = nextRecurringDue(task.due_date, task.recurring);
    if (nextDue) {
      const spawned = await tasks.insertOne({
        title: task.title,
        team: task.team,
        assigned_to: task.assigned_to,
        assigned_by: task.assigned_by,
        is_self_assigned: task.is_self_assigned,
        status: "todo",
        priority: task.priority,
        due_date: nextDue,
        estimated_minutes: task.estimated_minutes ?? null,
        completion_links: [],
        completion_note: null,
        created_at: new Date(),
        completed_at: null,
        description: task.description ?? null,
        labels: task.labels ?? [],
        checklist: (task.checklist ?? []).map((c) => ({ ...c, done: false })),
        dependencies: task.dependencies ?? [],
        recurring: task.recurring,
        updated_at: new Date(),
      });
      await logTaskActivity({
        taskId: spawned.insertedId.toString(),
        team: me.team,
        actor: me,
        action: "recurrence_spawned",
        details: `Next ${task.recurring} occurrence due ${nextDue.slice(0, 10)}`,
      });
    }
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function saveTaskCompletionDetails(
  taskId: string,
  rawLinks: string[],
  rawNote: string
) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (me.role === "admin") return { error: "Admins don't have a task board." };
  if (!ObjectId.isValid(taskId)) return { error: "Invalid task." };

  const tasks = await tasksCollection();
  const task = await tasks.findOne({ _id: new ObjectId(taskId), deleted_at: null });
  if (!task || task.team !== me.team) return { error: "Task not found." };

  const authError = await authorizeTaskEdit(me, task);
  if (authError) return { error: authError };

  const { links, error } = normalizeLinks(rawLinks);
  if (error) return { error };

  const trimmedNote = rawNote.trim().slice(0, MAX_NOTE_LENGTH);
  const completionNote = trimmedNote.length > 0 ? trimmedNote : null;

  const result = await tasks.updateOne(
    { _id: task._id, deleted_at: null },
    {
      $set: {
        completion_links: links,
        completion_note: completionNote,
        updated_at: new Date(),
      },
    }
  );
  if (result.matchedCount) {
    await logTaskActivity({
      taskId: task._id.toString(),
      team: me.team,
      actor: me,
      action: "completion_details_saved",
      details: `${links.length} deliverable link(s)`,
    });
  }

  revalidatePath("/dashboard");
  if (!result.matchedCount) return { error: "This task has been deleted." };
  return { success: true, completion_links: links, completion_note: completionNote };
}

export async function deleteTask(taskId: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not authorized." };
  if (!ObjectId.isValid(taskId)) return { error: "Invalid task." };
  const tasks = await tasksCollection();
  const filter = { _id: new ObjectId(taskId), team: me.team, assigned_by: new ObjectId(me.id), deleted_at: null };
  const task = await tasks.findOne(filter);
  if (!task) return { error: "Only the person who assigned this task can delete it, and it must still exist." };
  const profiles = await profilesCollection();
  const assignee = task.assigned_to ? await profiles.findOne({ _id: task.assigned_to }, { projection: { name: 1 } }) : null;
  // Atomic soft deletion keeps the task and audit together, including on retries.
  const result = await tasks.updateOne(filter, { $set: {
    deleted_at: new Date(),
    deletion: { actor_id: new ObjectId(me.id), actor_name: me.name, actor_role: me.role, assignee_name: assignee?.name ?? "Unassigned" },
  } });
  if (!result.modifiedCount) return { error: "This task has already been deleted." };
  await logTaskActivity({ taskId: task._id.toString(), team: me.team, actor: me, action: "deleted" });
  revalidatePath("/dashboard");
  return { success: true };
}
