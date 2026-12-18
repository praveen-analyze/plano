// Pure, deterministic insight computations over authorized task/profile data.
// Used by dashboard panels and the AI assistant actions — figures here are
// always computed from real rows; AI prose (Groq) only narrates these results.

import type { Profile, RecurringCadence, Task } from "@/lib/types";
import { dueAt } from "@/lib/report-context";

const DAY_MS = 86400000;

export function lastActivityMs(task: Task): number {
  const updated = task.updated_at ? Date.parse(task.updated_at) : NaN;
  if (Number.isFinite(updated)) return updated;
  const created = Date.parse(task.created_at);
  return Number.isFinite(created) ? created : 0;
}

export interface DateRange {
  fromMs: number;
  toMs: number;
}

export function rangeForPreset(preset: "today" | "yesterday" | "week" | "month", now = new Date()): DateRange {
  // IST day boundaries, matching report-context conventions.
  const indiaToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
  const dayStart = +new Date(`${indiaToday}T00:00:00+05:30`);
  switch (preset) {
    case "yesterday":
      return { fromMs: dayStart - DAY_MS, toMs: dayStart };
    case "week":
      return { fromMs: dayStart - 6 * DAY_MS, toMs: dayStart + DAY_MS };
    case "month":
      return { fromMs: dayStart - 29 * DAY_MS, toMs: dayStart + DAY_MS };
    default:
      return { fromMs: dayStart, toMs: dayStart + DAY_MS };
  }
}

export interface PersonWorkload {
  profileId: string;
  name: string;
  active: number;
  inProgress: number;
  overdue: number;
  doneInRange: number;
  estimatedMinutesActive: number;
}

export interface Insights {
  range: DateRange;
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  completedInRange: number;
  overdue: Task[];
  dueToday: Task[];
  dueSoon: Task[]; // due within 3 days, not done, not overdue/due-today
  staleInProgress: Task[]; // in_progress with no update for >7 days
  workload: PersonWorkload[];
  overloaded: PersonWorkload[];
  available: PersonWorkload[];
  averageCompletionMs: number | null;
  completionTrend14d: { date: string; count: number }[];
  priorities: { task: Task; score: number; reasons: string[] }[];
  blockers: { task: Task; kind: "overdue" | "stale" | "dependency" | "due_soon"; detail: string }[];
}

export function computeInsights(tasks: Task[], people: Profile[], range: DateRange, now = new Date()): Insights {
  const nowMs = now.getTime();
  const byStatus: Record<string, number> = { todo: 0, in_progress: 0, done: 0 };
  const byPriority: Record<string, number> = { urgent: 0, high: 0, medium: 0, low: 0 };
  const active = tasks.filter((t) => t.status !== "done");
  for (const t of tasks) {
    byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
    if (t.status !== "done") byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
  }

  const completedInRange = tasks.filter((t) => {
    if (t.status !== "done" || !t.completed_at) return false;
    const ms = Date.parse(t.completed_at);
    return ms >= range.fromMs && ms < range.toMs;
  });

  const isOverdue = (t: Task) => {
    if (t.status === "done" || !t.due_date) return false;
    const due = dueAt(t.due_date);
    return Number.isFinite(due) && due < nowMs;
  };
  const overdue = active.filter(isOverdue);
  const dueToday = active.filter((t) => {
    if (!t.due_date) return false;
    const due = dueAt(t.due_date);
    return Number.isFinite(due) && due >= nowMs && due < range.toMs;
  });
  const dueSoon = active.filter((t) => {
    if (!t.due_date || isOverdue(t)) return false;
    const due = dueAt(t.due_date);
    return Number.isFinite(due) && due >= range.toMs && due <= nowMs + 3 * DAY_MS;
  });
  const staleInProgress = active.filter(
    (t) => t.status === "in_progress" && nowMs - lastActivityMs(t) > 7 * DAY_MS
  );

  const nameById = new Map(people.map((p) => [p.id, p.name]));
  const perPerson = new Map<string, PersonWorkload>();
  for (const p of people) {
    perPerson.set(p.id, {
      profileId: p.id,
      name: p.name,
      active: 0,
      inProgress: 0,
      overdue: 0,
      doneInRange: 0,
      estimatedMinutesActive: 0,
    });
  }
  const ensure = (id: string): PersonWorkload => {
    let row = perPerson.get(id);
    if (!row) {
      row = {
        profileId: id,
        name: nameById.get(id) ?? "Former teammate",
        active: 0, inProgress: 0, overdue: 0, doneInRange: 0, estimatedMinutesActive: 0,
      };
      perPerson.set(id, row);
    }
    return row;
  };
  for (const t of active) {
    if (!t.assigned_to) continue;
    const row = ensure(t.assigned_to);
    row.active += 1;
    if (t.status === "in_progress") row.inProgress += 1;
    if (isOverdue(t)) row.overdue += 1;
    row.estimatedMinutesActive += t.estimated_minutes ?? 0;
  }
  for (const t of completedInRange) {
    if (t.assigned_to) ensure(t.assigned_to).doneInRange += 1;
  }
  const workload = [...perPerson.values()].sort((a, b) => b.active - a.active);
  const withActive = workload.filter((w) => w.active > 0);
  const avgActive = withActive.length ? withActive.reduce((s, w) => s + w.active, 0) / withActive.length : 0;
  const overloaded = workload.filter((w) => w.active > Math.max(10, avgActive * 1.5));
  const available = workload.filter((w) => w.active <= Math.max(2, avgActive * 0.5) && withActive.length > 1);

  // Average completion time only from tasks created before completion (reliable subset).
  const durations = tasks
    .filter((t) => t.status === "done" && t.completed_at)
    .map((t) => Date.parse(t.completed_at!) - Date.parse(t.created_at))
    .filter((ms) => Number.isFinite(ms) && ms > 0);
  const averageCompletionMs = durations.length >= 3 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;

  const trendStart = range.toMs - 14 * DAY_MS;
  const completionTrend14d = Array.from({ length: 14 }, (_, i) => {
    const dayStart = trendStart + i * DAY_MS;
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(dayStart));
    const count = tasks.filter((t) => {
      if (t.status !== "done" || !t.completed_at) return false;
      const ms = Date.parse(t.completed_at);
      return ms >= dayStart && ms < dayStart + DAY_MS;
    }).length;
    return { date, count };
  });

  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const priorities = computePriorities(tasks, taskById, nowMs);
  const blockers: Insights["blockers"] = [];
  for (const t of overdue) blockers.push({ task: t, kind: "overdue", detail: `Overdue since ${t.due_date}` });
  for (const t of staleInProgress) blockers.push({ task: t, kind: "stale", detail: "In progress with no update for over 7 days" });
  for (const t of active) {
    const pendingDeps = (t.dependencies ?? []).filter((d) => (taskById.get(d)?.status ?? "done") !== "done");
    if (pendingDeps.length) {
      blockers.push({
        task: t,
        kind: "dependency",
        detail: `Waiting on ${pendingDeps.length} unfinished ${pendingDeps.length === 1 ? "task" : "tasks"}`,
      });
    }
  }
  for (const t of dueSoon) {
    if (t.priority === "urgent" || t.priority === "high") {
      blockers.push({ task: t, kind: "due_soon", detail: `Due soon (${t.due_date}) with ${t.priority} priority` });
    }
  }

  return {
    range,
    total: tasks.length,
    byStatus,
    byPriority,
    completedInRange: completedInRange.length,
    overdue,
    dueToday,
    dueSoon,
    staleInProgress,
    workload,
    overloaded,
    available,
    averageCompletionMs,
    completionTrend14d,
    priorities,
    blockers,
  };
}

export function computePriorities(
  tasks: Task[],
  taskById: Map<string, Task>,
  nowMs = Date.now()
): Insights["priorities"] {
  const scored: Insights["priorities"] = [];
  for (const t of tasks) {
    if (t.status === "done") continue;
    let score = 0;
    const reasons: string[] = [];
    if (t.due_date) {
      const due = dueAt(t.due_date);
      if (Number.isFinite(due)) {
        if (due < nowMs) { score += 50; reasons.push(`Overdue (due ${t.due_date.slice(0, 10)})`); }
        else if (due < nowMs + DAY_MS) { score += 40; reasons.push("Due today"); }
        else if (due <= nowMs + 3 * DAY_MS) { score += 25; reasons.push(`Due within 3 days (${t.due_date.slice(0, 10)})`); }
      }
    }
    if (t.priority === "urgent") { score += 30; reasons.push("Urgent priority"); }
    else if (t.priority === "high") { score += 20; reasons.push("High priority"); }
    const pendingDeps = (t.dependencies ?? []).filter((d) => (taskById.get(d)?.status ?? "done") !== "done");
    if (pendingDeps.length) { score += 15; reasons.push(`Blocked by ${pendingDeps.length} unfinished ${pendingDeps.length === 1 ? "task" : "tasks"}`); }
    if (t.status === "in_progress" && nowMs - lastActivityMs(t) > 7 * DAY_MS) { score += 10; reasons.push("Stale — no update for over 7 days"); }
    scored.push({ task: t, score, reasons: reasons.length ? reasons : ["Active work"] });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, 5);
}

/** Deterministic natural-language task draft (fallback when Groq is unavailable/unparseable). */
export function parseTaskDraft(
  text: string,
  roster: Pick<Profile, "id" | "name" | "job_title" | "role">[],
  meId: string,
  now = new Date()
): {
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  assigneeId: string;
  assigneeReason: string;
  dueDate: string | null;
  estimatedMinutes: number | null;
} {
  const lower = text.toLowerCase();
  const title =
    text
      .replace(/^(please\s+)?(create|add|assign|make)\s+(a\s+)?task[:\s]*/i, "")
      .replace(/\s*(before|by|on)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|next week|next monday|next tuesday|next wednesday|next thursday|next friday|next saturday|next sunday)\b.*$/i, "")
      .replace(/\s*(with|as)\s+(low|medium|high|urgent)\s+priority\b.*$/i, "")
      .replace(/\s*assign.*$/i, "")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 200) || text.trim().slice(0, 200);

  const priority: "low" | "medium" | "high" | "urgent" = /urgent|asap|immediately|critical/.test(lower)
    ? "urgent"
    : /high priority|important|high /.test(lower)
      ? "high"
      : /low priority/.test(lower)
        ? "low"
        : "medium";

  // Due date: weekday names, tomorrow/today, or explicit yyyy-mm-dd.
  let dueDate: string | null = null;
  const iso = lower.match(/\d{4}-\d{2}-\d{2}/);
  const indiaDayStart = (d: Date) => {
    const s = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
    return +new Date(`${s}T00:00:00+05:30`);
  };
  const base = indiaDayStart(now);
  const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 10) + "T17:00";
  if (iso) dueDate = `${iso[0]}T17:00`;
  else if (/tomorrow/.test(lower)) dueDate = fmt(base + DAY_MS);
  else if (/today/.test(lower)) dueDate = fmt(base);
  else {
    const days: Record<string, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
    const m = lower.match(/(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
    if (m) {
      const target = days[m[2]];
      const currentDay = new Date(base).getUTCDay();
      let delta = (target - currentDay + 7) % 7;
      if (delta === 0 || m[1]) delta += 7;
      dueDate = fmt(base + delta * DAY_MS);
    }
  }

  let estimatedMinutes: number | null = null;
  const est = lower.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h\b|minutes?|mins?)\b/);
  if (est) {
    const n = parseFloat(est[1]);
    estimatedMinutes = /hour|hrs?|^h\b/.test(est[2]) ? Math.round(n * 60) : Math.round(n);
  }

  // Assignee: job-title / name keyword match against the authorized roster.
  let assignee = roster.find((r) => r.id === meId) ?? roster[0];
  let assigneeReason = "Assigned to you (no specialist match found).";
  if (assignee) {
    const scored = roster
      .map((r) => {
        let s = 0;
        const hay = `${r.name} ${r.job_title}`.toLowerCase();
        for (const word of lower.split(/[^a-z]+/).filter((w) => w.length > 3)) {
          if (hay.includes(word)) s += 2;
        }
        if (/developer|development|web/.test(lower) && /develop|web|engineer/.test(hay)) s += 5;
        if (/seo|content|writer|writing/.test(lower) && /seo|content|writer/.test(hay)) s += 5;
        if (/design/.test(lower) && /design/.test(hay)) s += 5;
        return { r, s };
      })
      .sort((a, b) => b.s - a.s);
    if (scored[0] && scored[0].s > 0) {
      assignee = scored[0].r;
      assigneeReason = `Suggested ${assignee.name} (${assignee.job_title || "teammate"}) based on role/title keywords in your request.`;
    }
  }

  return {
    title,
    description: text.slice(0, 2000),
    priority,
    assigneeId: assignee?.id ?? meId,
    assigneeReason,
    dueDate,
    estimatedMinutes,
  };
}

export function nextRecurringDue(dueDate: string | null, cadence: RecurringCadence): string | null {
  if (!dueDate) return null;
  const ms = dueAt(dueDate);
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  if (cadence === "daily") d.setDate(d.getDate() + 1);
  else if (cadence === "weekly") d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
