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
import { istDateKey } from "@/lib/attendance";
import { attendanceCollection, attendanceToJSON, getTeamSettings, profileToJSON, profilesCollection, taskToJSON, tasksCollection } from "@/lib/db";

export default async function DashboardPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.role === "admin") redirect("/admin");

  const canSeeAnalytics = me.role === "tl" || me.role === "owner_manager";

  // Independent of each other — only the per-team settings gate the task
  // filter below, so fetch the collection handles and settings together
  // instead of waiting on each round trip in turn.
  const [profiles, tasksColl, attendanceColl, settings] = await Promise.all([
    profilesCollection(),
    tasksCollection(),
    attendanceCollection(),
    getTeamSettings(me.team),
  ]);

  const filter: { team: Profile["team"]; assigned_to?: ObjectId; is_self_assigned?: { $ne: true } } =
    { team: me.team };
  if (me.role === "worker") {
    filter.assigned_to = new ObjectId(me.id);
  } else if (!settings.tl_sees_self_assigned) {
    filter.is_self_assigned = { $ne: true };
  }

  const needsAllTeamTasks = canSeeAnalytics && !settings.tl_sees_self_assigned;

  const [teammateDocs, taskDocs, allTeamDocs, deletionActivity, attendanceDocs] = await Promise.all([
    profiles.find({ team: me.team, role: { $ne: "admin" } }).toArray(),
    tasksColl.find({ ...filter, deleted_at: null }).sort({ created_at: -1 }).toArray(),
    needsAllTeamTasks
      ? tasksColl.find({ team: me.team, deleted_at: null }).sort({ created_at: -1 }).toArray()
      : Promise.resolve(null),
    canSeeAnalytics ? getDeletedTaskActivity() : Promise.resolve(undefined),
    // Leads see everyone who has checked in today; everyone else only their own row.
    attendanceColl
      .find(canSeeAnalytics ? { team: me.team, date: istDateKey() } : { user_id: new ObjectId(me.id), date: istDateKey() })
      .toArray(),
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

  return (
    <AppShell
      me={me}
      title="Dashboard"
      subtitle={
        me.role === "worker"
          ? "Your assigned tasks, deadlines, and completion updates"
          : "Team workload analytics, charts, and Kanban task queue"
      }
      active="dashboard"
    >
      <LazyReportChat />
      {canSeeAnalytics && <LazyAnalyticsPanel tasks={analyticsTasks} teammates={teammates} />}
      <div className={canSeeAnalytics ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}>
        {canSeeAnalytics && <TopPerformers tasks={analyticsTasks} teammates={teammates} />}
        <AttendanceCard me={me} teammates={teammates} todayRecords={todayAttendance} teamView={canSeeAnalytics} />
      </div>
      <TaskBoard deletionActivity={deletionActivity} me={me} teammates={teammates || []} tasks={tasks || []} />
    </AppShell>
  );
}
