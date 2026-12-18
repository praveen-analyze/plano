"use server";

import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import {
  getTeamSettings,
  profileToJSON,
  profilesCollection,
  tasksCollection,
  taskToJSON,
  type TaskDoc,
} from "@/lib/db";
import type { Priority, Profile, Task } from "@/lib/types";
import { computeInsights, parseTaskDraft, rangeForPreset, type Insights } from "@/lib/ai-insights";
import { checkAiRateLimit, groqChat, logAiUsage } from "@/lib/ai-guard";

export type InsightsPreset = "today" | "yesterday" | "week" | "month";
const PRESETS: InsightsPreset[] = ["today", "yesterday", "week", "month"];

// Mirrors reports.ts visibility exactly: workers only their own assigned
// tasks; TLs respect tl_sees_self_assigned; owners see the team.
async function loadAuthorizedData(me: Profile) {
  const settings = await getTeamSettings(me.team);
  const isWorker = me.role === "worker";
  const profiles = await profilesCollection();
  const peopleDocs = await profiles
    .find(
      isWorker
        ? { team: me.team, _id: new ObjectId(me.id) }
        : { team: me.team, role: { $ne: "admin" } }
    )
    .toArray();
  const people = peopleDocs.map(profileToJSON);
  const tasksColl = await tasksCollection();
  const docs: TaskDoc[] = await tasksColl
    .find({
      team: me.team,
      deleted_at: null,
      ...(isWorker ? { assigned_to: new ObjectId(me.id) } : {}),
      ...(me.role === "tl" && !settings.tl_sees_self_assigned ? { is_self_assigned: { $ne: true } } : {}),
    })
    .sort({ created_at: -1 })
    .limit(1001)
    .toArray();
  return { people, tasks: docs.map((d) => taskToJSON(d as never)) as Task[] };
}

function nameOf(people: Profile[], id: string | null | undefined): string {
  if (!id) return "Unassigned";
  return people.find((p) => p.id === id)?.name ?? "Former teammate";
}

function fmtTask(t: Task, people: Profile[]): string {
  const due = t.due_date ? `due ${t.due_date.slice(0, 10)}` : "no due date";
  return `${t.title} (${t.status.replace("_", " ")}, ${t.priority}, ${due}) — ${nameOf(people, t.assigned_to)}`;
}

function deterministicSummary(insights: Insights, people: Profile[], preset: string): string {
  const lines: string[] = [];
  lines.push(`## Summary (${preset})`);
  lines.push(`- ${insights.total} visible/completed tasks: ${insights.byStatus.done ?? 0} completed, ${insights.byStatus.in_progress ?? 0} in progress, ${insights.byStatus.todo ?? 0} not started`);
  lines.push(`- Completed in selected period: ${insights.completedInRange}`);
  lines.push(`- Overdue now: ${insights.overdue.length} · Due today: ${insights.dueToday.length} · Due within 3 days: ${insights.dueSoon.length}`);
  lines.push(`- Stale in-progress (no update 7+ days): ${insights.staleInProgress.length}`);
  if (insights.averageCompletionMs != null) {
    const days = Math.round((insights.averageCompletionMs / 86400000) * 10) / 10;
    lines.push(`- Average completion time (completed tasks with both dates): ${days} days`);
  }
  if (insights.priorities.length) {
    lines.push(`## Recommended priorities`);
    for (const p of insights.priorities) {
      lines.push(`- ${p.task.title}: ${p.reasons.join("; ")}`);
    }
  }
  if (insights.blockers.length) {
    lines.push(`## Blockers and risks`);
    for (const b of insights.blockers.slice(0, 8)) {
      lines.push(`- ${b.task.title}: ${b.detail}`);
    }
  }
  const topWorkload = insights.workload.filter((w) => w.active > 0).slice(0, 5);
  if (topWorkload.length) {
    lines.push(`## Workload`);
    for (const w of topWorkload) {
      lines.push(`- ${w.name}: ${w.active} active (${w.inProgress} in progress, ${w.overdue} overdue)`);
    }
    if (insights.overloaded.length) {
      lines.push(`- Overloaded: ${insights.overloaded.map((w) => w.name).join(", ")}`);
    }
    if (insights.available.length && people.length > 1) {
      lines.push(`- With capacity: ${insights.available.slice(0, 3).map((w) => w.name).join(", ")}`);
    }
  }
  void people;
  return lines.join("\n");
}

async function narrate(me: Profile, kind: string, deterministic: string, question?: string): Promise<string> {
  const started = Date.now();
  const aiText = await groqChat(
    [
      {
        role: "system",
        content:
          "You are Plano Ai summarizing VERIFIED team statistics. Rewrite the supplied summary clearly using short '## Heading' lines and '- bullet' lines only. Never add tasks, people, numbers or reasons that are not in the supplied summary. Do not invent delay causes.",
      },
      {
        role: "user",
        content: `${question ? `Question: ${question}\n\n` : ""}Verified summary:\n${deterministic}`,
      },
    ],
    { temperature: 0.2, maxCompletionTokens: 1800 }
  );
  await logAiUsage({
    userId: me.id,
    team: me.team,
    kind,
    provider: aiText ? "groq" : "deterministic",
    success: true,
    latencyMs: Date.now() - started,
  });
  return aiText?.trim() ? aiText : deterministic;
}

export async function getAiInsights(preset: InsightsPreset = "today") {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "AI insights aren't available for Admin accounts." };
  if (!PRESETS.includes(preset)) return { error: "Choose a valid period." };
  if (!checkAiRateLimit(me.id)) return { error: "You're asking too quickly — please wait a minute." };
  try {
    const { people, tasks } = await loadAuthorizedData(me);
    if (tasks.length > 1000) return { error: "Too many tasks for an AI summary right now. Narrow the backlog first." };
    const insights = computeInsights(tasks, people, rangeForPreset(preset), new Date());
    const deterministic = deterministicSummary(insights, people, preset);
    const answer = await narrate(me, "insights", deterministic);
    return {
      answer,
      preset,
      stats: {
        total: insights.total,
        completedInRange: insights.completedInRange,
        overdue: insights.overdue.length,
        dueToday: insights.dueToday.length,
        byStatus: insights.byStatus,
      },
    };
  } catch {
    return { error: "Unable to generate insights right now. Please try again." };
  }
}

export async function askAssistantInsights(question: string, preset: InsightsPreset = "today") {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "AI insights aren't available for Admin accounts." };
  const q = question.trim().slice(0, 600);
  if (!q) return { error: "Ask a question first." };
  if (!PRESETS.includes(preset)) preset = "today";
  if (!checkAiRateLimit(me.id)) return { error: "You're asking too quickly — please wait a minute." };
  try {
    const { people, tasks } = await loadAuthorizedData(me);
    if (tasks.length > 1000) return { error: "Too many tasks for an AI summary right now." };
    const lower = q.toLowerCase();
    let rangePreset: InsightsPreset = preset;
    if (/yesterday/.test(lower)) rangePreset = "yesterday";
    else if (/this week|last 7|weekly/.test(lower)) rangePreset = "week";
    else if (/this month|last 30|monthly/.test(lower)) rangePreset = "month";
    const insights = computeInsights(tasks, people, rangeForPreset(rangePreset), new Date());

    const sections: string[] = [];
    if (/priorit|first|urgent|next/.test(lower) && insights.priorities.length) {
      sections.push(`## Recommended priorities`);
      for (const p of insights.priorities) sections.push(`- ${p.task.title}: ${p.reasons.join("; ")}`);
    }
    if (/block|delay|risk|stuck|waiting/.test(lower) && insights.blockers.length) {
      sections.push(`## Blockers and risks`);
      for (const b of insights.blockers.slice(0, 8)) sections.push(`- ${b.task.title}: ${b.detail}`);
    }
    if (/workload|capacity|overload|balanced|who.*busy|pending.*work/.test(lower)) {
      sections.push(`## Workload`);
      for (const w of insights.workload.filter((w) => w.active > 0).slice(0, 6)) {
        sections.push(`- ${w.name}: ${w.active} active (${w.inProgress} in progress, ${w.overdue} overdue, est. ${w.estimatedMinutesActive} min)`);
      }
      if (insights.overloaded.length) sections.push(`- Overloaded: ${insights.overloaded.map((w) => w.name).join(", ")}`);
      if (insights.available.length) sections.push(`- With capacity: ${insights.available.slice(0, 3).map((w) => w.name).join(", ")}`);
    }
    if (/overdue/.test(lower)) {
      sections.push(`## Overdue tasks`);
      if (!insights.overdue.length) sections.push(`- None right now`);
      for (const t of insights.overdue.slice(0, 10)) sections.push(`- ${fmtTask(t, people)}`);
    }
    if (/due|deadline|today|tomorrow|upcoming/.test(lower)) {
      sections.push(`## Deadlines`);
      if (!insights.dueToday.length && !insights.dueSoon.length) sections.push(`- Nothing due today or within 3 days`);
      for (const t of insights.dueToday) sections.push(`- Due today: ${fmtTask(t, people)}`);
      for (const t of insights.dueSoon) sections.push(`- Due soon: ${fmtTask(t, people)}`);
    }
    if (/complet|done|yesterday|week|month|report|summary|performance/.test(lower) || !sections.length) {
      sections.push(deterministicSummary(insights, people, rangePreset));
    }
    // Compare-to-last-week style questions get a second deterministic window.
    if (/compare|last week|previous/.test(lower)) {
      const prev = computeInsights(
        tasks,
        people,
        { fromMs: rangeForPreset("week").fromMs - 7 * 86400000, toMs: rangeForPreset("week").fromMs },
        new Date()
      );
      sections.push(`## Comparison with previous week`);
      sections.push(`- Completed previous week: ${prev.completedInRange} vs current week window: ${insights.completedInRange}`);
    }

    const deterministic = sections.join("\n");
    const answer = await narrate(me, "ask_insights", deterministic, q);
    return { answer, preset: rangePreset };
  } catch {
    return { error: "Unable to answer right now. Please try again." };
  }
}

export interface TaskDraft {
  title: string;
  description: string;
  priority: Priority;
  assigneeId: string;
  assigneeName: string;
  assigneeReason: string;
  dueDate: string | null;
  estimatedMinutes: number | null;
  source: "groq" | "rules";
}

export async function draftTaskFromText(text: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not signed in." };
  const clean = text.trim().slice(0, 1000);
  if (clean.length < 8) return { error: "Describe the task in a sentence or two." };
  if (!checkAiRateLimit(me.id, 15)) return { error: "You're drafting too quickly — please wait a minute." };

  try {
    const profiles = await profilesCollection();
    const rosterDocs = await profiles.find({ team: me.team, role: { $ne: "admin" } }).toArray();
    const roster = rosterDocs.map(profileToJSON);
    const allowed =
      me.role === "worker" && !me.can_assign_others
        ? roster.filter((r) => r.id === me.id)
        : me.role === "worker"
          ? roster.filter((r) => r.role === "worker")
          : roster;
    const allowedIds = new Set(allowed.map((r) => r.id));
    const fallback = parseTaskDraft(clean, allowed, me.id);

    const started = Date.now();
    const aiText = await groqChat(
      [
        {
          role: "system",
          content:
            'Extract a task draft as JSON only: {"title":string,"description":string,"priority":"low|medium|high|urgent","assigneeId":string,"dueDate":string|null,"estimatedMinutes":number|null}. dueDate must be ISO date/datetime or null. assigneeId must be copied from the provided roster ids or null. Never invent people.',
        },
        {
          role: "user",
          content: JSON.stringify({ request: clean, roster: allowed.map((r) => ({ id: r.id, name: r.name, job_title: r.job_title, role: r.role })) }),
        },
      ],
      { temperature: 0.1, maxCompletionTokens: 800, timeoutMs: 20_000 }
    );
    await logAiUsage({
      userId: me.id,
      team: me.team,
      kind: "task_draft",
      provider: aiText ? "groq" : "rules",
      success: true,
      latencyMs: Date.now() - started,
    });

    if (aiText) {
      try {
        const start = aiText.indexOf("{");
        const end = aiText.lastIndexOf("}");
        const raw = JSON.parse(aiText.slice(start, end + 1)) as Record<string, unknown>;
        const priority = (["low", "medium", "high", "urgent"].includes(String(raw.priority)) ? String(raw.priority) : fallback.priority) as Priority;
        const assigneeId =
          typeof raw.assigneeId === "string" && allowedIds.has(raw.assigneeId) ? raw.assigneeId : fallback.assigneeId;
        const assignee = allowed.find((r) => r.id === assigneeId);
        let dueDate: string | null = typeof raw.dueDate === "string" ? raw.dueDate : fallback.dueDate;
        if (dueDate) {
          const ms = Date.parse(dueDate);
          const now = Date.now();
          if (!Number.isFinite(ms) || ms < now - 86400000 || ms > now + 90 * 86400000) dueDate = fallback.dueDate;
        }
        const estRaw = Number(raw.estimatedMinutes);
        const estimatedMinutes =
          Number.isFinite(estRaw) && estRaw > 0 ? Math.min(Math.round(estRaw), 43200) : fallback.estimatedMinutes;
        return {
          draft: {
            title: (typeof raw.title === "string" && raw.title.trim() ? raw.title : fallback.title).slice(0, 200),
            description: (typeof raw.description === "string" && raw.description.trim() ? raw.description : fallback.description).slice(0, 2000),
            priority,
            assigneeId,
            assigneeName: assignee?.name ?? fallback.assigneeId,
            assigneeReason:
              assigneeId === fallback.assigneeId ? fallback.assigneeReason : "Suggested by AI from your request and the authorized roster.",
            dueDate,
            estimatedMinutes,
            source: "groq" as const,
          } satisfies TaskDraft,
        };
      } catch {
        // fall through to deterministic draft
      }
    }

    const assignee = allowed.find((r) => r.id === fallback.assigneeId);
    return {
      draft: {
        ...fallback,
        assigneeName: assignee?.name ?? me.name,
        source: "rules" as const,
      } satisfies TaskDraft,
    };
  } catch {
    return { error: "Could not draft that task right now. Please fill the form manually." };
  }
}
