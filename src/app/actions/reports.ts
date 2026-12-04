"use server";

import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { getTeamSettings, profileToJSON, profilesCollection, tasksCollection, taskToJSON } from "@/lib/db";
import type { Role } from "@/lib/types";
import { buildReportContext, deadlineState, PLANO_AI_PROMPT } from "@/lib/report-context";

type Message = { role: "user" | "assistant"; content: string };

export interface SeoMemberOverview {
  id: string;
  name: string;
  role: Role;
  job_title: string;
  avatar_url: string | null;
  done: { id: string; title: string; completedOnDate: boolean; note: string | null }[];
  inProgress: { id: string; title: string; overdue: boolean }[];
  todo: { id: string; title: string; overdue: boolean }[];
}

export async function getSeoTeamOverview(date: string): Promise<{
  error?: string;
  date?: string;
  members?: SeoMemberOverview[];
}> {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") {
    return { error: "Reports aren't available for Admin accounts." };
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: "Choose a valid date." };
  }
  const start = new Date(date + "T00:00:00+05:30");
  if (!Number.isFinite(start.getTime()) || new Date(start.getTime() + 19800000).toISOString().slice(0, 10) !== date) {
    return { error: "Choose a valid date." };
  }
  const end = new Date(start.getTime() + 86400000);
  if (start.getTime() > Date.now()) {
    return { error: "Choose today or an earlier date." };
  }

  const isWorker = me.role === "worker";

  try {
    const settings = await getTeamSettings(me.team);
    const profiles = await profilesCollection();
    const profileDocs = await profiles
      .find(isWorker ? { team: me.team, _id: new ObjectId(me.id) } : { team: me.team, role: { $in: ["tl", "worker"] } })
      .sort({ name: 1 })
      .toArray();
    const people = profileDocs.map(profileToJSON);

    // Order Team Leads first, then Workers alphabetically.
    people.sort((a, b) => {
      if (a.role !== b.role) return a.role === "tl" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    const tasks = await tasksCollection();
    const taskDocs = await tasks
      .find({
        team: me.team,
        deleted_at: null,
        // Workers only ever see their own tasks, same as the task board.
        ...(isWorker ? { assigned_to: new ObjectId(me.id) } : {}),
        ...(me.role === "tl" && !settings.tl_sees_self_assigned ? { is_self_assigned: { $ne: true } } : {}),
        created_at: { $lt: end },
      })
      .sort({ created_at: -1 })
      .toArray();

    const now = new Date();
    const startMs = start.getTime();
    const endMs = end.getTime();

    const byPerson = new Map<string, SeoMemberOverview>(
      people.map((p) => [
        p.id,
        {
          id: p.id,
          name: p.name,
          role: p.role,
          job_title: p.job_title,
          avatar_url: p.avatar_url,
          done: [],
          inProgress: [],
          todo: [],
        },
      ])
    );

    for (const doc of taskDocs) {
      const task = taskToJSON(doc);
      if (!task.assigned_to || !byPerson.has(task.assigned_to)) continue;
      const entry = byPerson.get(task.assigned_to)!;
      if (task.status === "done") {
        const completedMs = task.completed_at ? Date.parse(task.completed_at) : NaN;
        const completedOnDate = Number.isFinite(completedMs) && completedMs >= startMs && completedMs < endMs;
        entry.done.push({
          id: task.id,
          title: task.title,
          completedOnDate,
          note: task.completion_note,
        });
      } else if (task.status === "in_progress") {
        entry.inProgress.push({
          id: task.id,
          title: task.title,
          overdue: deadlineState(task, now) === "overdue",
        });
      } else {
        entry.todo.push({
          id: task.id,
          title: task.title,
          overdue: deadlineState(task, now) === "overdue",
        });
      }
    }

    return { date, members: [...byPerson.values()] };
  } catch {
    return { error: "Unable to load SEO team report right now." };
  }
}

export async function askReport(date: string, history: Message[]) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") {
    return { error: "Reports aren't available for Admin accounts." };
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Choose a valid date." };
  const start = new Date(date + "T00:00:00+05:30");
  if (!Number.isFinite(start.getTime()) || new Date(start.getTime() + 19800000).toISOString().slice(0, 10) !== date) {
    return { error: "Choose a valid date." };
  }
  const end = new Date(start.getTime() + 86400000);
  if (start.getTime() > Date.now()) return { error: "Choose today or an earlier date." };
  if (!Array.isArray(history) || history.length < 1 || history.length > 21 ||
      history.some(m => !m || !["user", "assistant"].includes(m.role) ||
        typeof m.content !== "string" || !m.content.trim() || m.content.length > 24000) ||
      history[history.length - 1].role !== "user") return { error: "Invalid conversation. Start a new report." };
  if (history.reduce((n, m) => n + m.content.length, 0) > 100000) return { error: "Conversation is too long. Generate a new report." };
  const key = process.env.GROQ_API_KEY;
  if (!key) return { error: "Report chat is not configured. Add GROQ_API_KEY to the server environment." };

  const isWorker = me.role === "worker";

  try {
    const settings = await getTeamSettings(me.team);
    const tasks = await tasksCollection();
    const docs = await tasks.find({
      team: me.team, deleted_at: null,
      // Workers only ever see their own tasks, same as the task board.
      ...(isWorker ? { assigned_to: new ObjectId(me.id) } : {}),
      ...(me.role === "tl" && !settings.tl_sees_self_assigned ? { is_self_assigned: { $ne: true } } : {}),
      created_at: { $lt: end },
    }).sort({ created_at: -1 }).limit(501).toArray();
    if (docs.length > 500) return { error: "This report exceeds 500 tasks. Narrow the team's task backlog before generating a report." };
    const profiles = await profilesCollection();
    const people = await profiles.find(
      isWorker ? { team: me.team, _id: new ObjectId(me.id) } : { team: me.team, role: { $ne: "admin" } },
      { projection: { name: 1 } }
    ).toArray();
    const visibilityLimited = isWorker || (me.role === "tl" && !settings.tl_sees_self_assigned);
    const context = JSON.stringify(buildReportContext(docs.map(taskToJSON), people.map(p => ({ id: p._id.toString(), name: p.name })), date, new Date(), visibilityLimited));
    if (context.length > 120000) return { error: "Report data is too large. Please reduce the task backlog." };
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.2, max_completion_tokens: 8000,
        messages: [
          { role: "system", content: PLANO_AI_PROMPT + "\nAuthorized report data:\n" + context },
          ...history,
        ],
      }),
    });
    if (!response.ok) return { error: response.status === 429 ? "Groq is busy or its quota is exhausted. Please try again later." : "Groq could not generate the report. Check the server API key and model configuration." };
    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return { error: "No report was returned. Please try again." };
    if (result?.choices?.[0]?.finish_reason === "length" || answer.length > 24000) return { error: "The full team report is too long. Ask about a specific person or status." };
    return { answer };
  } catch {
    return { error: "Unable to load the report right now. Please try again." };
  }
}
