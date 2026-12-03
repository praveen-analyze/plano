"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Priority, Profile, Task, TaskStatus } from "@/lib/types";
import { formatEstimatedTime, roleLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import { StatusGlyph } from "@/components/StatusGlyph";
import { ChevronDownIcon, ClockIcon, DownloadIcon, ResetIcon } from "@/components/Icons";
import SelectMenu, { type SelectOption } from "@/components/SelectMenu";
import ExportReportModal from "@/components/ExportReportModal";

const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "blocked", "done"];
const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
};
const STATUS_COLOR: Record<TaskStatus, string> = {
  todo: "#667085",
  in_progress: "#465fff",
  blocked: "#f04438",
  done: "#12b76a",
};
const STATUS_BADGE: Record<TaskStatus, string> = {
  todo: "bg-[var(--ta-todo-wash)] text-[var(--ta-todo)]",
  in_progress: "bg-[var(--ta-progress-wash)] text-[var(--ta-progress)]",
  blocked: "bg-[var(--ta-blocked-wash)] text-[var(--ta-blocked)]",
  done: "bg-[var(--ta-done-wash)] text-[var(--ta-done)]",
};

const PRIORITY_ORDER: Priority[] = ["urgent", "high", "medium", "low"];
const PRIORITY_LABEL: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};
const PRIORITY_COLOR: Record<Priority, string> = {
  urgent: "#f04438",
  high: "#f79009",
  medium: "#465fff",
  low: "#98a2b3",
};

function dueDateOnly(dueDate: string | null): Date | null {
  if (!dueDate) return null;
  const datePart = dueDate.split("T")[0];
  const d = new Date(`${datePart}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const TOOLTIP_STYLE = {
  backgroundColor: "var(--ta-surface)",
  borderColor: "var(--ta-border)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "var(--ta-ink)",
  boxShadow: "var(--ta-shadow-sm)",
};

export default function AnalyticsPanel({
  tasks,
  teammates,
}: {
  tasks: Task[];
  teammates: Profile[];
}) {
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const exportCandidateTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (assigneeFilter === "all" || t.assigned_to === assigneeFilter) &&
          (statusFilter === "all" || t.status === statusFilter) &&
          (priorityFilter === "all" || t.priority === priorityFilter)
      ),
    [tasks, assigneeFilter, statusFilter, priorityFilter]
  );

  const hasFilters =
    assigneeFilter !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    dateFrom !== "" ||
    dateTo !== "";

  function resetFilters() {
    setAssigneeFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setDateFrom("");
    setDateTo("");
  }

  const inDateRange = useMemo(() => {
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`) : null;
    const to = dateTo ? new Date(`${dateTo}T23:59:59`) : null;
    return (task: Task) => {
      if (!from && !to) return true;
      const due = dueDateOnly(task.due_date);
      if (!due) return false;
      if (from && due < from) return false;
      if (to && due > to) return false;
      return true;
    };
  }, [dateFrom, dateTo]);

  const scopedByAssigneePriorityDate = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (assigneeFilter === "all" || t.assigned_to === assigneeFilter) &&
          (priorityFilter === "all" || t.priority === priorityFilter) &&
          inDateRange(t)
      ),
    [tasks, assigneeFilter, priorityFilter, inDateRange]
  );

  const scopedTasks = useMemo(
    () =>
      scopedByAssigneePriorityDate.filter(
        (t) => statusFilter === "all" || t.status === statusFilter
      ),
    [scopedByAssigneePriorityDate, statusFilter]
  );

  const statusCountsAll = useMemo(() => {
    const counts = new Map<TaskStatus, number>();
    const minutes = new Map<TaskStatus, number>();
    STATUS_ORDER.forEach((s) => {
      counts.set(s, 0);
      minutes.set(s, 0);
    });
    scopedTasks.forEach((t) => {
      counts.set(t.status, (counts.get(t.status) || 0) + 1);
      if (t.estimated_minutes) {
        minutes.set(t.status, (minutes.get(t.status) || 0) + t.estimated_minutes);
      }
    });
    return { counts, minutes };
  }, [scopedTasks]);

  const statusChartData = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        name: STATUS_LABEL[status],
        value: statusCountsAll.counts.get(status) || 0,
      })).filter((entry) => entry.value > 0),
    [statusCountsAll]
  );

  const priorityChartData = useMemo(
    () =>
      PRIORITY_ORDER.map((priority) => {
        const matching = scopedTasks.filter((t) => t.priority === priority);
        return {
          priority,
          name: PRIORITY_LABEL[priority],
          count: matching.length,
        };
      }),
    [scopedTasks]
  );

  const workloadByTeammateData = useMemo(() => {
    return teammates
      .filter((p) => assigneeFilter === "all" || p.id === assigneeFilter)
      .map((p) => {
        const personTasks = scopedTasks.filter((t) => t.assigned_to === p.id);
        return {
          name: p.name.split(" ")[0],
          todo: personTasks.filter((t) => t.status === "todo").length,
          in_progress: personTasks.filter((t) => t.status === "in_progress").length,
          blocked: personTasks.filter((t) => t.status === "blocked").length,
          done: personTasks.filter((t) => t.status === "done").length,
        };
      });
  }, [teammates, scopedTasks, assigneeFilter]);

  const completionByPerson = useMemo(() => {
    const counts = new Map<string, number>();
    const totals = new Map<string, number>();
    const estMins = new Map<string, number>();
    scopedByAssigneePriorityDate.forEach((t) => {
      if (!t.assigned_to) return;
      totals.set(t.assigned_to, (totals.get(t.assigned_to) || 0) + 1);
      if (t.estimated_minutes) {
        estMins.set(t.assigned_to, (estMins.get(t.assigned_to) || 0) + t.estimated_minutes);
      }
      if (t.status === "done") {
        counts.set(t.assigned_to, (counts.get(t.assigned_to) || 0) + 1);
      }
    });
    return teammates
      .map((p) => ({
        profile: p,
        count: counts.get(p.id) || 0,
        total: totals.get(p.id) || 0,
        estimatedMinutes: estMins.get(p.id) || 0,
      }))
      .filter((row) => assigneeFilter === "all" || row.profile.id === assigneeFilter)
      .sort((a, b) => b.count - a.count);
  }, [scopedByAssigneePriorityDate, teammates, assigneeFilter]);

  const totalInScope = scopedTasks.length;
  const doneInScope = statusCountsAll.counts.get("done") || 0;
  const completionPct = totalInScope > 0 ? Math.round((doneInScope / totalInScope) * 100) : 0;
  const totalEstMinutes = scopedTasks.reduce((sum, t) => sum + (t.estimated_minutes || 0), 0);

  const assigneeOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "Everyone" },
      ...teammates.map((t) => ({
        value: t.id,
        label: t.name,
        hint: t.job_title || roleLabel(t.role),
      })),
    ],
    [teammates]
  );

  const statusFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "All statuses" },
      ...STATUS_ORDER.map((s) => ({
        value: s,
        label: STATUS_LABEL[s],
        dotColor: STATUS_COLOR[s],
      })),
    ],
    []
  );

  const priorityFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "All priorities" },
      ...PRIORITY_ORDER.map((p) => ({
        value: p,
        label: PRIORITY_LABEL[p],
        dotColor: PRIORITY_COLOR[p],
      })),
    ],
    []
  );

  const targetGaugeData = [
    { name: "Completed", value: completionPct, fill: "var(--ta-brand)" },
    { name: "Remaining", value: Math.max(0, 100 - completionPct), fill: "var(--ta-chart-track)" },
  ];

  return (
    <section aria-labelledby="analytics-heading" className="space-y-3">
      {/* Compact Single-Row KPI + Team Completion Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {STATUS_ORDER.map((status) => {
          const count = statusCountsAll.counts.get(status) || 0;
          const mins = statusCountsAll.minutes.get(status) || 0;
          const share = totalInScope > 0 ? Math.round((count / totalInScope) * 100) : 0;
          const isSelected = statusFilter === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(isSelected ? "all" : status)}
              aria-pressed={isSelected}
              className={`ta-card px-3.5 py-3 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[var(--ta-brand)] ring-2 ring-[var(--ta-brand)]/15"
                  : "hover:border-[var(--ta-border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--ta-surface-subtle)]">
                    <StatusGlyph status={status} className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-[var(--ta-ink-muted)] truncate">
                    {STATUS_LABEL[status]}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums shrink-0 ${STATUS_BADGE[status]}`}
                >
                  {share}%
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[var(--ta-ink)]">
                  {count}
                </span>
                {mins > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-[var(--ta-ink-muted)]">
                    {formatEstimatedTime(mins)}
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {/* Compact Completion Summary Card */}
        <div className="col-span-2 sm:col-span-1 ta-card px-3.5 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--ta-ink-muted)]">Completion</span>
            <span className="rounded-full bg-[var(--ta-done-wash)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--ta-done)]">
              {doneInScope}/{totalInScope} done
            </span>
          </div>

          <div className="mt-2 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[var(--ta-ink)]">
                {completionPct}%
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--ta-ink-muted)]">
                {totalEstMinutes > 0 ? formatEstimatedTime(totalEstMinutes) : `${totalInScope} tasks`}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1.5 w-full rounded-full bg-[var(--ta-chart-track)] overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[var(--ta-brand)] transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Slim Controls Bar (Filters + Charts Expanders) */}
      <div className="ta-card px-4 py-2.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 id="analytics-heading" className="text-sm font-semibold text-[var(--ta-ink)]">
              Analytics
            </h2>
            <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--ta-ink-secondary)]">
              {totalInScope} {totalInScope === 1 ? "task" : "tasks"}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
              >
                <ResetIcon className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>Export Report</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showFilters || hasFilters
                  ? "border-[var(--ta-brand)]/40 bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                  : "border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
              }`}
            >
              <span>{showFilters ? "Hide Filters" : "Filters"}</span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${showFilters ? "rotate-180" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setShowCharts((v) => !v)}
              aria-expanded={showCharts}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showCharts
                  ? "border-[var(--ta-brand)] bg-[var(--ta-brand)] text-white"
                  : "border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
              }`}
            >
              <span>{showCharts ? "Hide Charts" : "View Charts"}</span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${showCharts ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2.5 border-t border-[var(--ta-border-subtle)]">
            <div>
              <label
                htmlFor="analytics-assignee"
                className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
              >
                Assignee
              </label>
              <SelectMenu
                id="analytics-assignee"
                value={assigneeFilter}
                onChange={setAssigneeFilter}
                options={assigneeOptions}
                size="sm"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-status"
                className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
              >
                Status
              </label>
              <SelectMenu
                id="analytics-status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusFilterOptions}
                size="sm"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-priority"
                className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
              >
                Priority
              </label>
              <SelectMenu
                id="analytics-priority"
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={priorityFilterOptions}
                size="sm"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-due-from"
                className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
              >
                Due from
              </label>
              <input
                id="analytics-due-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="ta-input h-8 font-mono text-base sm:text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-due-to"
                className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
              >
                Due to
              </label>
              <input
                id="analytics-due-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="ta-input h-8 font-mono text-base sm:text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Expandable Full TailAdmin Charts */}
      {showCharts && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-7 ta-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--ta-ink)]">
                    Workload by Teammate
                  </h3>
                  <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
                    Task breakdown per person across statuses
                  </p>
                </div>
              </div>
              {totalInScope === 0 ? (
                <div className="h-52 flex flex-col items-center justify-center text-center">
                  <p className="text-sm font-medium text-[var(--ta-ink-secondary)]">
                    No tasks match the selected filters.
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ta-brand)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={workloadByTeammateData}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      barSize={26}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--ta-chart-grid)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "var(--ta-ink-muted)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--ta-ink-muted)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "var(--ta-ink-secondary)" }} />
                      <Bar dataKey="done" name="Done" stackId="a" fill={STATUS_COLOR.done} />
                      <Bar
                        dataKey="in_progress"
                        name="In progress"
                        stackId="a"
                        fill={STATUS_COLOR.in_progress}
                      />
                      <Bar dataKey="todo" name="To do" stackId="a" fill={STATUS_COLOR.todo} />
                      <Bar
                        dataKey="blocked"
                        name="Blocked"
                        stackId="a"
                        fill={STATUS_COLOR.blocked}
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="xl:col-span-5 ta-card overflow-hidden flex flex-col justify-between">
              <div className="p-5">
                <h3 className="text-base font-semibold text-[var(--ta-ink)]">Team Completion</h3>
                <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
                  Progress toward completing scoped tasks
                </p>

                <div className="h-40 relative mt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={targetGaugeData}
                        dataKey="value"
                        startAngle={180}
                        endAngle={0}
                        cx="50%"
                        cy="80%"
                        innerRadius={60}
                        outerRadius={78}
                        stroke="none"
                        cornerRadius={6}
                      >
                        {targetGaugeData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center"
                  >
                    <span className="text-3xl font-bold tabular-nums text-[var(--ta-ink)]">
                      {completionPct}%
                    </span>
                    <span className="mt-1 rounded-full bg-[var(--ta-done-wash)] px-2.5 py-0.5 text-xs font-medium text-[var(--ta-done)]">
                      {doneInScope} of {totalInScope} done
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[var(--ta-border)] bg-[var(--ta-surface-subtle)] border-t border-[var(--ta-border)] py-3 text-center">
                <div>
                  <div className="text-xs text-[var(--ta-ink-muted)]">Total</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--ta-ink)]">
                    {totalInScope}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--ta-ink-muted)]">Est. Effort</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--ta-ink)]">
                    {formatEstimatedTime(totalEstMinutes)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--ta-ink-muted)]">Completed</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--ta-done)]">
                    {doneInScope}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {totalInScope > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="ta-card p-5">
                <h3 className="text-base font-semibold text-[var(--ta-ink)]">Tasks by Status</h3>
                <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5 mb-2">
                  Share of queue by current state
                </p>
                <div className="h-52 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={2.5}
                        stroke="var(--ta-surface)"
                        strokeWidth={2}
                      >
                        {statusChartData.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLOR[entry.status]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "var(--ta-ink-secondary)" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-7"
                  >
                    <span className="text-xl font-bold tabular-nums text-[var(--ta-ink)]">
                      {totalInScope}
                    </span>
                    <span className="text-[11px] text-[var(--ta-ink-muted)]">Tasks</span>
                  </div>
                </div>
              </div>

              <div className="ta-card p-5">
                <h3 className="text-base font-semibold text-[var(--ta-ink)]">Tasks by Priority</h3>
                <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5 mb-2">
                  Urgency distribution across active tasks
                </p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={priorityChartData}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 6, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--ta-chart-grid)"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--ta-ink-muted)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={58}
                        tick={{ fontSize: 12, fill: "var(--ta-ink-secondary)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Tasks" radius={[0, 6, 6, 0]} barSize={20}>
                        {priorityChartData.map((entry) => (
                          <Cell key={entry.priority} fill={PRIORITY_COLOR[entry.priority]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="ta-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-[var(--ta-ink)]">Who Completed What</h3>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--ta-ink-muted)]">
                    <ClockIcon className="h-3.5 w-3.5" />
                    Effort
                  </span>
                </div>

                <div className="divide-y divide-[var(--ta-border-subtle)] max-h-52 overflow-y-auto pr-1">
                  {completionByPerson.map(({ profile, count, total, estimatedMinutes }) => {
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={profile.id} className="py-2.5 first:pt-0.5 last:pb-0.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar name={profile.name} size="xs" />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[var(--ta-ink)] truncate">
                                {profile.name}
                              </div>
                              <div className="text-[11px] text-[var(--ta-ink-muted)] truncate">
                                {profile.job_title || roleLabel(profile.role)}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-semibold tabular-nums text-[var(--ta-ink)]">
                              {count}/{total}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-[var(--ta-ink-muted)]">
                              {formatEstimatedTime(estimatedMinutes)}
                            </div>
                          </div>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 w-full rounded-full bg-[var(--ta-surface-subtle)] overflow-hidden"
                        >
                          <div
                            className="h-full rounded-full bg-[var(--ta-brand)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {completionByPerson.length === 0 && (
                    <p className="py-6 text-center text-sm text-[var(--ta-ink-muted)]">
                      No teammates to show.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ExportReportModal
        open={showExportModal}
        tasks={exportCandidateTasks}
        initialDateFrom={dateFrom}
        initialDateTo={dateTo}
        onClose={() => setShowExportModal(false)}
      />
    </section>
  );
}
