// MongoDB document shapes and converters to the plain, Mongo-agnostic
// `Profile` / `Task` types the rest of the app (pages, components) uses.

import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type {
  AttendanceRecord,
  ChatConversation,
  ChatConversationKind,
  ChatMessage,
  Priority,
  Profile,
  Role,
  Task,
  TaskStatus,
  Team,
  TeamSettings,
} from "@/lib/types";

export interface ProfileDoc {
  _id?: ObjectId;
  employee_id: string;
  employee_id_lower: string;
  password_hash: string;
  notifications_seen_at?: Date;
  name: string;
  team: Team;
  role: Role;
  job_title?: string;
  avatar_url?: string | null;
  email?: string;
  phone?: string;
  location?: string;
  bio?: string;
  timezone?: string;
  can_assign_others?: boolean;
  is_admin: boolean;
  created_at: Date;
}

export interface TaskDoc {
  _id?: ObjectId;
  title: string;
  team: Team;
  assigned_to: ObjectId | null;
  assigned_by: ObjectId | null;
  is_self_assigned: boolean;
  status: TaskStatus | "blocked";
  priority: Priority;
  due_date: string | null;
  estimated_minutes?: number | null;
  completion_links?: string[];
  completion_note?: string | null;
  created_at: Date;
  completed_at: Date | null;
  deleted_at?: Date | null;
  deletion?: { actor_id: ObjectId; actor_name: string; actor_role: Role; assignee_name: string };
  // Upgrade fields — optional for backward compatibility with older documents.
  description?: string | null;
  labels?: string[];
  checklist?: { id: string; title: string; done: boolean }[];
  dependencies?: ObjectId[];
  recurring?: "daily" | "weekly" | "monthly" | null;
  updated_at?: Date | null;
}

export interface TaskCommentDoc {
  _id?: ObjectId;
  task_id: ObjectId;
  team: Team;
  author_id: ObjectId;
  author_name: string;
  body: string;
  created_at: Date;
}

export interface TaskActivityDoc {
  _id?: ObjectId;
  task_id: ObjectId;
  team: Team;
  actor_id: ObjectId;
  actor_name: string;
  action: string;
  details?: string | null;
  created_at: Date;
}

export interface TaskTemplateDoc {
  _id?: ObjectId;
  team: Team;
  name: string;
  scope: "personal" | "team";
  created_by: ObjectId;
  payload: {
    title: string;
    description: string;
    labels: string[];
    checklist: string[];
    priority: Priority;
    estimated_minutes: number | null;
    recurring: "daily" | "weekly" | "monthly" | null;
  };
  created_at: Date;
}

export interface SavedFilterDoc {
  _id?: ObjectId;
  user_id: ObjectId;
  name: string;
  filters: { q: string; assignment: string; assignee: string; status: string; priority: string; view: string };
  created_at: Date;
}

export interface AiUsageLogDoc {
  _id?: ObjectId;
  user_id: ObjectId;
  team: Team;
  kind: string;
  provider: string;
  success: boolean;
  latency_ms?: number | null;
  created_at: Date;
}

export interface TeamSettingsDoc {
  _id: Team;
  tl_sees_self_assigned: boolean;
  workers_can_assign_others: boolean;
}

export interface ChatConversationDoc {
  _id?: ObjectId;
  team: Team;
  kind: ChatConversationKind;
  name?: string | null;
  // Manually curated by the creator (and, for a group, an Owner/Manager).
  member_ids: ObjectId[];
  created_by: ObjectId;
  created_at: Date;
  last_message_at?: Date | null;
}

export interface ChatMessageDoc {
  _id?: ObjectId;
  team: Team;
  // A ChatConversationDoc _id, or the literal "team" for the whole-team channel.
  conversation_id: ObjectId | "team";
  sender_id: ObjectId;
  text: string;
  mention_ids: ObjectId[];
  created_at: Date;
  edited_at?: Date | null;
  // Soft delete: text/mention_ids are cleared server-side when this is set.
  deleted_at?: Date | null;
}

// One row per (user, conversation) — tracks how far a user has read, so
// unread counts can be computed without a per-message "seen by" list.
export interface ChatReadDoc {
  _id?: ObjectId;
  team: Team;
  user_id: ObjectId;
  conversation_id: ObjectId | "team";
  last_read_at: Date;
}

export interface AttendanceDoc {
  _id?: ObjectId;
  team: Team;
  user_id: ObjectId;
  date: string;
  check_in: Date;
  check_out: Date | null;
}

const DEFAULT_TEAM_SETTINGS: Omit<TeamSettingsDoc, "_id"> = {
  tl_sees_self_assigned: true,
  workers_can_assign_others: false,
};

export async function profilesCollection(): Promise<Collection<ProfileDoc>> {
  const db = await getDb();
  return db.collection<ProfileDoc>("profiles");
}

export async function tasksCollection(): Promise<Collection<TaskDoc>> {
  const db = await getDb();
  return db.collection<TaskDoc>("tasks");
}

export async function teamSettingsCollection(): Promise<Collection<TeamSettingsDoc>> {
  const db = await getDb();
  return db.collection<TeamSettingsDoc>("team_settings");
}

export async function chatConversationsCollection(): Promise<Collection<ChatConversationDoc>> {
  const db = await getDb();
  return db.collection<ChatConversationDoc>("chat_conversations");
}

export async function chatMessagesCollection(): Promise<Collection<ChatMessageDoc>> {
  const db = await getDb();
  return db.collection<ChatMessageDoc>("chat_messages");
}

export async function chatReadsCollection(): Promise<Collection<ChatReadDoc>> {
  const db = await getDb();
  return db.collection<ChatReadDoc>("chat_reads");
}

export async function attendanceCollection(): Promise<Collection<AttendanceDoc>> {
  const db = await getDb();
  return db.collection<AttendanceDoc>("attendance");
}

export async function taskCommentsCollection(): Promise<Collection<TaskCommentDoc>> {
  const db = await getDb();
  return db.collection<TaskCommentDoc>("task_comments");
}

export async function taskActivitiesCollection(): Promise<Collection<TaskActivityDoc>> {
  const db = await getDb();
  return db.collection<TaskActivityDoc>("task_activities");
}

export async function taskTemplatesCollection(): Promise<Collection<TaskTemplateDoc>> {
  const db = await getDb();
  return db.collection<TaskTemplateDoc>("task_templates");
}

export async function savedFiltersCollection(): Promise<Collection<SavedFilterDoc>> {
  const db = await getDb();
  return db.collection<SavedFilterDoc>("saved_filters");
}

export async function aiUsageLogsCollection(): Promise<Collection<AiUsageLogDoc>> {
  const db = await getDb();
  return db.collection<AiUsageLogDoc>("ai_usage_logs");
}

export async function getTeamSettings(team: Team): Promise<TeamSettings> {
  const collection = await teamSettingsCollection();
  const doc = await collection.findOne({ _id: team });
  return {
    team,
    tl_sees_self_assigned: doc?.tl_sees_self_assigned ?? DEFAULT_TEAM_SETTINGS.tl_sees_self_assigned,
    workers_can_assign_others:
      doc?.workers_can_assign_others ?? DEFAULT_TEAM_SETTINGS.workers_can_assign_others,
  };
}

export function profileToJSON(doc: WithId<ProfileDoc>): Profile {
  const defaultAssign = doc.role === "tl" || doc.role === "owner_manager";
  return {
    id: doc._id.toString(),
    employee_id: doc.employee_id,
    name: doc.name,
    team: doc.team,
    role: doc.role,
    job_title: doc.job_title?.trim() ?? "",
    avatar_url: typeof doc.avatar_url === "string" && doc.avatar_url.length > 0 ? doc.avatar_url : null,
    email: doc.email?.trim() ?? "",
    phone: doc.phone?.trim() ?? "",
    location: doc.location?.trim() ?? "",
    bio: doc.bio?.trim() ?? "",
    timezone: doc.timezone?.trim() ?? "Asia/Kolkata (IST)",
    can_assign_others: doc.can_assign_others ?? defaultAssign,
    is_admin: doc.is_admin,
  };
}

export function taskToJSON(doc: WithId<TaskDoc>): Task {
  return {
    id: doc._id.toString(),
    title: doc.title,
    team: doc.team,
    assigned_to: doc.assigned_to ? doc.assigned_to.toString() : null,
    assigned_by: doc.assigned_by ? doc.assigned_by.toString() : null,
    is_self_assigned: doc.is_self_assigned,
    status: doc.status === "blocked" ? "todo" : doc.status,
    priority: doc.priority,
    due_date: doc.due_date,
    estimated_minutes:
      typeof doc.estimated_minutes === "number" && Number.isFinite(doc.estimated_minutes)
        ? doc.estimated_minutes
        : null,
    completion_links: Array.isArray(doc.completion_links)
      ? doc.completion_links.filter((l): l is string => typeof l === "string" && l.trim().length > 0)
      : [],
    completion_note: typeof doc.completion_note === "string" ? doc.completion_note : null,
    created_at: doc.created_at.toISOString(),
    completed_at: doc.completed_at ? doc.completed_at.toISOString() : null,
    description: typeof doc.description === "string" && doc.description.trim() ? doc.description : null,
    labels: Array.isArray(doc.labels)
      ? doc.labels.filter((l): l is string => typeof l === "string" && l.trim().length > 0).slice(0, 10)
      : [],
    checklist: Array.isArray(doc.checklist)
      ? doc.checklist
          .filter((c) => c && typeof c.title === "string" && c.title.trim().length > 0)
          .slice(0, 30)
          .map((c) => ({ id: String(c.id || c.title), title: c.title, done: c.done === true }))
      : [],
    dependencies: Array.isArray(doc.dependencies)
      ? doc.dependencies.filter((d) => d instanceof ObjectId).map((d) => d.toString())
      : [],
    recurring: doc.recurring === "daily" || doc.recurring === "weekly" || doc.recurring === "monthly" ? doc.recurring : null,
    updated_at: doc.updated_at ? doc.updated_at.toISOString() : doc.created_at.toISOString(),
  };
}

export function taskCommentToJSON(doc: WithId<TaskCommentDoc>): import("@/lib/types").TaskComment {
  return {
    id: doc._id.toString(),
    task_id: doc.task_id.toString(),
    author_id: doc.author_id.toString(),
    author_name: doc.author_name,
    body: doc.body,
    created_at: doc.created_at.toISOString(),
  };
}

export function taskActivityToJSON(doc: WithId<TaskActivityDoc>): import("@/lib/types").TaskActivity {
  return {
    id: doc._id.toString(),
    task_id: doc.task_id.toString(),
    team: doc.team,
    actor_id: doc.actor_id.toString(),
    actor_name: doc.actor_name,
    action: doc.action,
    details: typeof doc.details === "string" ? doc.details : null,
    created_at: doc.created_at.toISOString(),
  };
}

export function taskTemplateToJSON(doc: WithId<TaskTemplateDoc>): import("@/lib/types").TaskTemplate {
  return {
    id: doc._id.toString(),
    name: doc.name,
    scope: doc.scope,
    created_by: doc.created_by.toString(),
    payload: {
      title: doc.payload?.title ?? "",
      description: doc.payload?.description ?? "",
      labels: Array.isArray(doc.payload?.labels) ? doc.payload.labels : [],
      checklist: Array.isArray(doc.payload?.checklist) ? doc.payload.checklist : [],
      priority: doc.payload?.priority ?? "medium",
      estimated_minutes: doc.payload?.estimated_minutes ?? null,
      recurring: doc.payload?.recurring ?? null,
    },
  };
}

export function savedFilterToJSON(doc: WithId<SavedFilterDoc>): import("@/lib/types").SavedFilter {
  return {
    id: doc._id.toString(),
    name: doc.name,
    filters: {
      q: doc.filters?.q ?? "",
      assignment: doc.filters?.assignment ?? "all",
      assignee: doc.filters?.assignee ?? "all",
      status: doc.filters?.status ?? "all",
      priority: doc.filters?.priority ?? "all",
      view: doc.filters?.view ?? "board",
    },
  };
}

// unreadCount is computed by the caller (it depends on the viewer), not stored on the doc.
export function chatConversationToJSON(doc: WithId<ChatConversationDoc>, unreadCount = 0): ChatConversation {
  return {
    id: doc._id.toString(),
    kind: doc.kind,
    name: typeof doc.name === "string" && doc.name.length > 0 ? doc.name : null,
    member_ids: doc.member_ids.map((id) => id.toString()),
    created_by: doc.created_by.toString(),
    created_at: doc.created_at.toISOString(),
    last_message_at: doc.last_message_at ? doc.last_message_at.toISOString() : null,
    unread_count: unreadCount,
  };
}

export function chatMessageToJSON(doc: WithId<ChatMessageDoc>): ChatMessage {
  const deleted = Boolean(doc.deleted_at);
  return {
    id: doc._id.toString(),
    conversation_id: doc.conversation_id === "team" ? "team" : doc.conversation_id.toString(),
    sender_id: doc.sender_id.toString(),
    text: deleted ? "" : doc.text,
    mention_ids: deleted ? [] : doc.mention_ids.map((id) => id.toString()),
    created_at: doc.created_at.toISOString(),
    edited: Boolean(doc.edited_at),
    deleted,
  };
}

export function attendanceToJSON(doc: WithId<AttendanceDoc>): AttendanceRecord {
  return {
    user_id: doc.user_id.toString(),
    date: doc.date,
    check_in: doc.check_in.toISOString(),
    check_out: doc.check_out ? doc.check_out.toISOString() : null,
  };
}
