import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import AppShell from "@/components/AppShell";
import { getDeletedTaskActivity } from "@/app/actions/deletions";
import ReportChat from "@/components/ReportChat";
import TaskBoard from "@/components/TaskBoard";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import type { Profile, Task } from "@/lib/types";
import { getCurrentUser } from "@/lib/auth";
import { getTeamSettings, profileToJSON, profilesCollection, taskToJSON, tasksCollection } from "@/lib/db";

export default async function DashboardPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.role === "admin") redirect("/admin");

  const profiles = await profilesCollection();
  const teammateDocs = await profiles.find({ team: me.team, role: { $ne: "admin" } }).toArray();
  const teammates: Profile[] = teammateDocs.map(profileToJSON);
  const profileById = new Map(teammates.map((p) => [p.id, p]));

  const settings = await getTeamSettings(me.team);

  const filter: { team: Profile["team"]; assigned_to?: ObjectId; is_self_assigned?: { $ne: true } } =
    { team: me.team };
  if (me.role === "worker") {
    filter.assigned_to = new ObjectId(me.id);
  } else if (!settings.tl_sees_self_assigned) {
    filter.is_self_assigned = { $ne: true };
  }

  const tasksColl = await tasksCollection();
  const taskDocs = await tasksColl.find({ ...filter, deleted_at: null }).sort({ created_at: -1 }).toArray();
  const tasks: Task[] = taskDocs.map((doc) => {
    const task = taskToJSON(doc);
    return {
      ...task,
      assignee: task.assigned_to ? profileById.get(task.assigned_to) ?? null : null,
      assigner: task.assigned_by ? profileById.get(task.assigned_by) ?? null : null,
    };
  });

  const canSeeAnalytics = me.role === "tl" || me.role === "owner_manager";
  let analyticsTasks: Task[] = tasks;
  if (canSeeAnalytics && !settings.tl_sees_self_assigned) {
    const allTeamDocs = await tasksColl.find({ team: me.team, deleted_at: null }).sort({ created_at: -1 }).toArray();
    analyticsTasks = allTeamDocs.map((doc) => {
      const task = taskToJSON(doc);
      return {
        ...task,
        assignee: task.assigned_to ? profileById.get(task.assigned_to) ?? null : null,
        assigner: task.assigned_by ? profileById.get(task.assigned_by) ?? null : null,
      };
    });
  }

  const deletionActivity = canSeeAnalytics ? await getDeletedTaskActivity() : undefined;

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
      {canSeeAnalytics && <ReportChat />}
      {canSeeAnalytics && <AnalyticsPanel tasks={analyticsTasks} teammates={teammates} />}
      <TaskBoard deletionActivity={deletionActivity} me={me} teammates={teammates || []} tasks={tasks || []} />
    </AppShell>
  );
}
