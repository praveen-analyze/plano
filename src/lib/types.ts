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
  assignee?: Profile | null;
  assigner?: Profile | null;
}

// One row per team — kept for visibility configuration.
export interface TeamSettings {
  team: Team;
  tl_sees_self_assigned: boolean;
  workers_can_assign_others: boolean;
}
