import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import AppShell from "@/components/AppShell";
import { getDeletedTaskActivity } from "@/app/actions/deletions";
import TaskBoard from "@/components/TaskBoard";
import { LazyAnalyticsPanel, LazyReportChat } from "@/components/LazyDashboardWidgets";
import type { Profile, Task } from "@/lib/types";
import { getCurrentUser } from "@/lib/auth";
import AttendanceCard from "@/components/AttendanceCard";
import TopPerformers from "@/components/TopPerformers";
import Avatar from "@/components/Avatar";
import CountUp from "@/components/motion/CountUp";
import { PlusIcon } from "@/components/Icons";
import { teamLabel } from "@/lib/labels";
import { istDateKey } from "@/lib/attendance";
import { attendanceCollection, attendanceToJSON, getTeamSettings, profileToJSON, profilesCollection, taskToJSON, tasksCollection } from "@/lib/db";
import { getTaskBoardFilter } from "@/lib/task-visibility";
import { computeInsights, rangeForPreset } from "@/lib/ai-insights";
import { getSavedFilters, getTemplates } from "@/app/actions/task-extras";
import { InsightsPanels, type InsightsViewData } from "@/components/dashboard/InsightsPanels";

export default async function DashboardPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.role === "admin") redirect("/admin");

  const canSeeAnalytics = me.role === "tl" || me.role === "owner_manager";

  // One parallel wave for everything independent of the task filter:
  // settings, roster, and today's attendance start together (collection
  // handles resolve instantly once connected). Only the board-filtered task
  // queries wait for settings — that removes a full round trip from the page.
  const [, tasksColl, , settings, teammateDocs, attendanceDocs] = await Promise.all([
    profilesCollection(),
    tasksCollection(),
    attendanceCollection(),
    getTeamSettings(me.team),
    profilesCollection().then((c) => c.find({ team: me.team, role: { $ne: "admin" } }).toArray()),
    // Leads see everyone who has checked in today; everyone else only their own row.
    attendanceCollection().then((c) =>
      c
        .find(canSeeAnalytics ? { team: me.team, date: istDateKey() } : { user_id: new ObjectId(me.id), date: istDateKey() })
        .toArray()
    ),
  ]);

  const filter = getTaskBoardFilter(me, settings.tl_sees_self_assigned);

  const needsAllTeamTasks = canSeeAnalytics && !settings.tl_sees_self_assigned;

  const [taskDocs, allTeamDocs, deletionActivity, templatesRes, savedFiltersRes] = await Promise.all([
    tasksColl.find({ ...filter, deleted_at: null }).sort({ created_at: -1 }).toArray(),
    needsAllTeamTasks
      ? tasksColl.find({ team: me.team, deleted_at: null }).sort({ created_at: -1 }).toArray()
      : Promise.resolve(null),
    canSeeAnalytics ? getDeletedTaskActivity() : Promise.resolve(undefined),
    getTemplates(),
    getSavedFilters(),
  ]);

  const teammates: Profile[] = teammateDocs.map(profileToJSON);
  const profileById = new Map(teammates.map((p) => [p.id, p]));

  const toTask = (doc: Parameters<typeof taskToJSON>[0]): Task => {
    const task = taskToJSON(doc);
    return {
      ...task,
      assignee: task.assigned_to ? profileById.get(task.assigned_to) ?? null : null,
      assigner: task.assigned_by ? profileById.get(task.assigned_by) ?? null : null,
    };
  };

  const todayAttendance = attendanceDocs.map(attendanceToJSON);

  const tasks: Task[] = taskDocs.map(toTask);
  const analyticsTasks: Task[] = allTeamDocs ? allTeamDocs.map(toTask) : tasks;

  // Deterministic insights over already-fetched rows (no extra queries).
  const insightsRaw = computeInsights(canSeeAnalytics ? analyticsTasks : tasks, teammates, rangeForPreset("week"));
  const insightsData: InsightsViewData = {
    overdue: insightsRaw.overdue.slice(0, 6).map((t) => ({ id: t.id, title: t.title, assigneeName: t.assignee?.name ?? "Unassigned", due: t.due_date?.slice(0, 10) ?? null })),
    dueSoon: [...insightsRaw.dueToday, ...insightsRaw.dueSoon].slice(0, 6).map((t) => ({ id: t.id, title: t.title, assigneeName: t.assignee?.name ?? "Unassigned", due: t.due_date?.slice(0, 10) ?? null })),
    stale: insightsRaw.staleInProgress.slice(0, 4).map((t) => ({ id: t.id, title: t.title, assigneeName: t.assignee?.name ?? "Unassigned" })),
    priorities: insightsRaw.priorities.map((p) => ({ id: p.task.id, title: p.task.title, priority: p.task.priority, reasons: p.reasons })),
    workload: insightsRaw.workload,
    overloadedNames: insightsRaw.overloaded.map((w) => w.name),
    trend: insightsRaw.completionTrend14d,
    completedInRange: insightsRaw.completedInRange,
    canSeeTeam: canSeeAnalytics,
  };
  const templates = "templates" in templatesRes && templatesRes.templates ? templatesRes.templates : [];
  const savedFilters = "filters" in savedFiltersRes && savedFiltersRes.filters ? savedFiltersRes.filters : [];

  return (
    <AppShell
      me={me}
      title="Dashboard"
      subtitle={
        me.role === "worker"
          ? "Tasks assigned to you and by you, with progress and completion updates"
          : "Team workload analytics, charts, and Kanban task queue"
      }
      active="dashboard"
    >
      {/* V22 hero banner */}
      <section className="v22-hero p-6 sm:p-8" aria-label="Team overview">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-xl">
            <h2 className="text-2xl sm:text-[2rem] font-semibold tracking-[-0.02em] leading-tight text-white">
              Work&rsquo;s always <span className="serif-accent">better</span> together
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              See what belongs to you, what&rsquo;s blocked, and what&rsquo;s due —
              across the whole {teamLabel(me.team)} team.
            </p>
            <a
              href="#tasks"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[var(--ta-peach)] px-4 py-2 text-sm font-semibold text-[#0a2e25] shadow-[0_8px_20px_rgba(242,166,90,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[var(--ta-peach-hover)]"
            >
              <PlusIcon className="h-4 w-4" />
              New task
            </a>
          </div>

          <div className="flex flex-col items-start gap-2.5 sm:items-end">
            <div className="stagger-pop flex items-center">
              {teammates.slice(0, 5).map((p) => (
                <span key={p.id} className="-ml-2.5 first:ml-0 ring-2 ring-[#0a2e25] rounded-full inline-flex">
                  <Avatar name={p.name} src={p.avatar_url} size="lg" />
                </span>
              ))}
              {teammates.length > 5 && (
                <span className="-ml-2.5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ta-mint-bright)] text-sm font-bold text-[#0a2e25] ring-2 ring-[#0a2e25]">
                  +{teammates.length - 5}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ta-mint-bright)] shadow-[0_0_8px_rgba(143,245,200,0.9)]" />
              {teammates.length} teammates
            </span>
          </div>
        </div>

        <div className="stagger-pop relative z-10 mt-7 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
          {[
            { label: "Total tasks", value: tasks.length },
            { label: "In progress", value: tasks.filter((t) => t.status === "in_progress").length },
            { label: "Done", value: tasks.filter((t) => t.status === "done").length },
          ].map((s) => (
            <div key={s.label} className="min-w-0 rounded-2xl bg-white/10 px-3 py-3 backdrop-blur-sm sm:px-4">
              <div className="text-2xl font-semibold tabular-nums text-white">
                <CountUp value={s.value} />
              </div>
              <div className="mt-0.5 truncate text-[9px] font-medium uppercase tracking-normal text-white/50 sm:text-[11px] sm:tracking-wider">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <LazyReportChat />
      {canSeeAnalytics && <LazyAnalyticsPanel tasks={analyticsTasks} teammates={teammates} />}
      <div className={canSeeAnalytics ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : "max-w-2xl"}>
        {canSeeAnalytics && <TopPerformers tasks={analyticsTasks} teammates={teammates} />}
        <AttendanceCard me={me} teammates={teammates} todayRecords={todayAttendance} teamView={canSeeAnalytics} />
      </div>
      <InsightsPanels data={insightsData} />
      <div id="tasks" className="scroll-mt-28">
        <TaskBoard deletionActivity={deletionActivity} me={me} teammates={teammates || []} tasks={tasks || []} templates={templates} savedFilters={savedFilters} />
      </div>
    </AppShell>
  );
}
