export type Role = "owner_manager" | "tl" | "worker" | "admin";
export type TaskStatus = "todo" | "in_progress" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Team = "seo" | "social_media";

export interface Profile {
  id: string;
  employee_id: string;
  name: string;
  team: Team;
  role: Role;
  job_title: string;
  avatar_url: string | null;
  email: string;
  phone: string;
  location: string;
  bio: string;
  timezone: string;
  can_assign_others: boolean;
  is_admin: boolean;
}

export type RecurringCadence = "daily" | "weekly" | "monthly";

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  team: Team;
  assigned_to: string | null;
  assigned_by: string | null;
  is_self_assigned: boolean;
  status: TaskStatus;
  priority: Priority;
  // "YYYY-MM-DDTHH:mm" (datetime-local value), or null if not set.
  due_date: string | null;
  // Estimated effort in minutes, or null if not set.
  estimated_minutes: number | null;
  // Attached reference links and short note added on/after completion.
  completion_links: string[];
  completion_note: string | null;
  created_at: string;
  completed_at: string | null;
  // Upgrade fields (all optional in older documents — converters default them).
  description: string | null;
  labels: string[];
  checklist: SubtaskItem[];
  dependencies: string[];
  recurring: RecurringCadence | null;
  updated_at: string | null;
  assignee?: Profile | null;
  assigner?: Profile | null;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface TaskActivity {
  id: string;
  task_id: string;
  team: Team;
  actor_id: string;
  actor_name: string;
  action: string;
  details: string | null;
  created_at: string;
}

export interface TaskTemplate {
  id: string;
  name: string;
  scope: "personal" | "team";
  created_by: string;
  payload: {
    title: string;
    description: string;
    labels: string[];
    checklist: string[];
    priority: Priority;
    estimated_minutes: number | null;
    recurring: RecurringCadence | null;
  };
}

export interface SavedFilter {
  id: string;
  name: string;
  filters: {
    q: string;
    assignment: string;
    assignee: string;
    status: string;
    priority: string;
    view: string;
  };
}

// One row per team — kept for visibility configuration.
export interface TeamSettings {
  team: Team;
  tl_sees_self_assigned: boolean;
  workers_can_assign_others: boolean;
}

export type ChatConversationKind = "dm" | "group";

export interface ChatConversation {
  id: string;
  kind: ChatConversationKind;
  // Group display name; always null for a DM (the UI shows the other member's name instead).
  name: string | null;
  member_ids: string[];
  created_by: string;
  created_at: string;
  last_message_at: string | null;
  // Messages in this conversation sent after this viewer's last read, excluding their own.
  unread_count: number;
}

export interface ChatMessage {
  id: string;
  // A ChatConversation id, or the literal "team" for the whole-team broadcast channel.
  conversation_id: string;
  sender_id: string;
  text: string;
  // Teammate ids tagged with "@Name" in the text, resolved server-side against real profiles.
  mention_ids: string[];
  created_at: string;
  // Set once edited, within the 15-minute edit window; text/mention_ids reflect the latest edit.
  edited: boolean;
  // Once true, text is cleared server-side; the UI shows a "message deleted" placeholder.
  deleted: boolean;
}

// One row per person per IST calendar day.
export interface AttendanceRecord {
  user_id: string;
  // "YYYY-MM-DD" in Asia/Kolkata
  date: string;
  check_in: string;
  check_out: string | null;
}
