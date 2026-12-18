"use server";

import { revalidatePath } from "next/cache";
import { ObjectId, type WithId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import {
  getTeamSettings,
  savedFiltersCollection,
  savedFilterToJSON,
  taskActivitiesCollection,
  taskActivityToJSON,
  taskCommentsCollection,
  taskCommentToJSON,
  taskTemplatesCollection,
  taskTemplateToJSON,
  tasksCollection,
  type TaskDoc,
} from "@/lib/db";
import type { Priority, Profile, RecurringCadence, TaskStatus } from "@/lib/types";
import { authorizeTaskEdit } from "@/app/actions/tasks";
import { logTaskActivity } from "@/lib/task-activity";

const VALID_STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const VALID_PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

type TaskRow = WithId<TaskDoc>;

async function loadTask(taskId: string): Promise<TaskRow | null> {
  if (!ObjectId.isValid(taskId)) return null;
  const tasks = await tasksCollection();
  return tasks.findOne({ _id: new ObjectId(taskId), deleted_at: null });
}

/** Read access mirrors board visibility (incl. the TL self-assigned setting). */
async function assertCanView(me: Profile, task: TaskRow): Promise<string | null> {
  if (task.team !== me.team) return "Task not found.";
  if (task.assigned_to?.toString() === me.id || task.assigned_by?.toString() === me.id) return null;
  if (me.role === "tl") {
    const settings = await getTeamSettings(me.team);
    if (!settings.tl_sees_self_assigned && task.is_self_assigned) {
      return "This task is not visible to you.";
    }
    return null;
  }
  if (me.role === "owner_manager") return null;
  return "This task is not visible to you.";
}

async function loadAuthorized(me: Profile, taskId: string, mode: "view" | "edit") {
  const task = await loadTask(taskId);
  if (!task) return { error: "Task not found." as const };
  if (mode === "view") {
    const err = await assertCanView(me, task);
    if (err) return { error: err };
  } else {
    const teamErr = await assertCanView(me, task);
    if (teamErr) return { error: teamErr };
    const editErr = await authorizeTaskEdit(me, task);
    if (editErr) return { error: editErr };
  }
  return { task: task! };
}

// ---------------- Comments & activity ----------------

export async function getTaskComments(taskId: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const loaded = await loadAuthorized(me, taskId, "view");
  if ("error" in loaded) return { error: loaded.error };
  const coll = await taskCommentsCollection();
  const docs = await coll.find({ task_id: new ObjectId(taskId) }).sort({ created_at: 1 }).limit(200).toArray();
  return { comments: docs.map(taskCommentToJSON) };
}

export async function addTaskComment(taskId: string, body: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const text = body.trim().slice(0, 1000);
  if (!text) return { error: "Comment cannot be empty." };
  const loaded = await loadAuthorized(me, taskId, "edit");
  if ("error" in loaded) return { error: loaded.error };
  const coll = await taskCommentsCollection();
  const inserted = await coll.insertOne({
    task_id: new ObjectId(taskId),
    team: me.team,
    author_id: new ObjectId(me.id),
    author_name: me.name,
    body: text,
    created_at: new Date(),
  });
  await logTaskActivity({ taskId, team: me.team, actor: me, action: "commented" });
  revalidatePath("/dashboard");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function getTaskActivity(taskId: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const loaded = await loadAuthorized(me, taskId, "view");
  if ("error" in loaded) return { error: loaded.error };
  const coll = await taskActivitiesCollection();
  const docs = await coll.find({ task_id: new ObjectId(taskId) }).sort({ created_at: -1 }).limit(100).toArray();
  return { activity: docs.map(taskActivityToJSON) };
}

// ---------------- Checklist / subtasks ----------------

export async function toggleSubtask(taskId: string, subtaskId: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const loaded = await loadAuthorized(me, taskId, "edit");
  if ("error" in loaded) return { error: loaded.error };
  const checklist = (loaded.task.checklist ?? []).map((c) =>
    c.id === subtaskId ? { ...c, done: !c.done } : c
  );
  if (!(loaded.task.checklist ?? []).some((c) => c.id === subtaskId)) return { error: "Checklist item not found." };
  const tasks = await tasksCollection();
  await tasks.updateOne({ _id: loaded.task._id }, { $set: { checklist, updated_at: new Date() } });
  await logTaskActivity({ taskId, team: me.team, actor: me, action: "checklist_updated" });
  revalidatePath("/dashboard");
  return { success: true, checklist };
}

export async function addSubtask(taskId: string, title: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const clean = title.trim().slice(0, 200);
  if (!clean) return { error: "Checklist item cannot be empty." };
  const loaded = await loadAuthorized(me, taskId, "edit");
  if ("error" in loaded) return { error: loaded.error };
  const checklist = loaded.task.checklist ?? [];
  if (checklist.length >= 30) return { error: "Checklist is limited to 30 items." };
  const item = { id: crypto.randomUUID(), title: clean, done: false };
  const next = [...checklist, item];
  const tasks = await tasksCollection();
  await tasks.updateOne({ _id: loaded.task._id }, { $set: { checklist: next, updated_at: new Date() } });
  await logTaskActivity({ taskId, team: me.team, actor: me, action: "checklist_updated", details: `Added "${clean}"` });
  revalidatePath("/dashboard");
  return { success: true, checklist: next };
}

// ---------------- Bulk updates ----------------

export async function bulkUpdateTasks(ids: string[], patch: { status?: TaskStatus; priority?: Priority }) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const unique = [...new Set(ids.filter((id) => ObjectId.isValid(id)))].slice(0, 50);
  if (!unique.length) return { error: "No tasks selected." };
  if (patch.status && !VALID_STATUSES.includes(patch.status)) return { error: "Invalid status." };
  if (patch.priority && !VALID_PRIORITIES.includes(patch.priority)) return { error: "Invalid priority." };
  if (!patch.status && !patch.priority) return { error: "Nothing to update." };

  const tasks = await tasksCollection();
  let updated = 0;
  const skipped: string[] = [];
  for (const id of unique) {
    const task = await tasks.findOne({ _id: new ObjectId(id), deleted_at: null });
    if (!task || task.team !== me.team) { skipped.push(id); continue; }
    if (await assertCanView(me, task)) { skipped.push(id); continue; }
    if (await authorizeTaskEdit(me, task)) { skipped.push(id); continue; }
    const $set: Record<string, unknown> = { updated_at: new Date() };
    if (patch.status) {
      $set.status = patch.status;
      $set.completed_at = patch.status === "done" ? task.completed_at ?? new Date() : null;
    }
    if (patch.priority) $set.priority = patch.priority;
    const res = await tasks.updateOne({ _id: task._id, deleted_at: null }, { $set });
    if (res.matchedCount) {
      updated++;
      await logTaskActivity({
        taskId: id,
        team: me.team,
        actor: me,
        action: "bulk_updated",
        details: [patch.status ? `status → ${patch.status}` : null, patch.priority ? `priority → ${patch.priority}` : null].filter(Boolean).join(", "),
      });
    } else skipped.push(id);
  }
  revalidatePath("/dashboard");
  return { success: true, updated, skipped: skipped.length };
}

// ---------------- Templates ----------------

export async function getTemplates() {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const coll = await taskTemplatesCollection();
  const canSeeTeam = me.role === "tl" || me.role === "owner_manager";
  const docs = await coll.find({
    team: me.team,
    $or: [{ created_by: new ObjectId(me.id) }, ...(canSeeTeam ? [{ scope: "team" as const }] : [])],
  }).sort({ created_at: -1 }).limit(50).toArray();
  return { templates: docs.map(taskTemplateToJSON) };
}

export async function saveTemplate(formData: FormData) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const name = String(formData.get("name") || "").trim().slice(0, 80);
  if (!name) return { error: "Template name is required." };
  const scopeRaw = String(formData.get("scope") || "personal");
  const scope: "personal" | "team" = scopeRaw === "team" ? "team" : "personal";
  if (scope === "team" && !(me.role === "tl" || me.role === "owner_manager")) {
    return { error: "Only Team Leads and Managers can create team templates." };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") || "{}"));
  } catch {
    return { error: "Invalid template payload." };
  }
  const p = (payload ?? {}) as Record<string, unknown>;
  const recurringRaw = String(p.recurring || "");
  const cleanPayload = {
    title: String(p.title || "").slice(0, 200),
    description: String(p.description || "").slice(0, 2000),
    labels: Array.isArray(p.labels) ? p.labels.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 30)).slice(0, 5) : [],
    checklist: Array.isArray(p.checklist) ? p.checklist.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 200)).slice(0, 20) : [],
    priority: (VALID_PRIORITIES.includes(p.priority as Priority) ? p.priority : "medium") as Priority,
    estimated_minutes: typeof p.estimated_minutes === "number" && Number.isFinite(p.estimated_minutes) ? Math.min(Math.round(p.estimated_minutes), 43200) : null,
    recurring: (recurringRaw === "daily" || recurringRaw === "weekly" || recurringRaw === "monthly" ? recurringRaw : null) as RecurringCadence | null,
  };
  const coll = await taskTemplatesCollection();
  const inserted = await coll.insertOne({
    team: me.team,
    name,
    scope,
    created_by: new ObjectId(me.id),
    payload: cleanPayload,
    created_at: new Date(),
  });
  revalidatePath("/dashboard");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function deleteTemplate(id: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  if (!ObjectId.isValid(id)) return { error: "Invalid template." };
  const coll = await taskTemplatesCollection();
  const doc = await coll.findOne({ _id: new ObjectId(id), team: me.team });
  if (!doc) return { error: "Template not found." };
  const isOwner = doc.created_by.toString() === me.id;
  const canManageTeam = doc.scope === "team" && (me.role === "tl" || me.role === "owner_manager");
  if (!isOwner && !canManageTeam) return { error: "You can only delete your own templates." };
  await coll.deleteOne({ _id: doc._id });
  revalidatePath("/dashboard");
  return { success: true };
}

// ---------------- Saved filters ----------------

export async function getSavedFilters() {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  const coll = await savedFiltersCollection();
  const docs = await coll.find({ user_id: new ObjectId(me.id) }).sort({ created_at: -1 }).limit(20).toArray();
  return { filters: docs.map(savedFilterToJSON) };
}

export async function saveSavedFilter(name: string, filters: unknown) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  const cleanName = name.trim().slice(0, 60);
  if (!cleanName) return { error: "Filter name is required." };
  const f = (filters ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max = 100) => (typeof v === "string" ? v.slice(0, max) : "");
  const coll = await savedFiltersCollection();
  const inserted = await coll.insertOne({
    user_id: new ObjectId(me.id),
    name: cleanName,
    filters: {
      q: str(f.q), assignment: str(f.assignment, 30) || "all", assignee: str(f.assignee, 40) || "all",
      status: str(f.status, 20) || "all", priority: str(f.priority, 20) || "all", view: str(f.view, 20) || "board",
    },
    created_at: new Date(),
  });
  revalidatePath("/dashboard");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function deleteSavedFilter(id: string) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (!ObjectId.isValid(id)) return { error: "Invalid filter." };
  const coll = await savedFiltersCollection();
  const res = await coll.deleteOne({ _id: new ObjectId(id), user_id: new ObjectId(me.id) });
  if (!res.deletedCount) return { error: "Saved filter not found." };
  revalidatePath("/dashboard");
  return { success: true };
}
