"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import type { Priority, Profile, SavedFilter, Task, TaskStatus, TaskTemplate } from "@/lib/types";
import {
  createTask,
  deleteTask,
  saveTaskCompletionDetails,
  updateTaskStatus,
} from "@/app/actions/tasks";
import {
  bulkUpdateTasks,
  deleteSavedFilter,
  saveSavedFilter,
  saveTemplate,
} from "@/app/actions/task-extras";
import { TaskDetailModal } from "@/components/task/TaskDetailPanel";
import { AiTaskDraftModal } from "@/components/task/AiTaskDraftModal";
import type { TaskDraft } from "@/app/actions/ai-insights";
import { deadlineState } from "@/lib/report-context";
import { formatEstimatedTime, roleLabel } from "@/lib/labels";
import TaskAgeBadge from "@/components/TaskAgeBadge";
import DeletedTasksPanel from "@/components/DeletedTasksPanel";
import type { DeletionActivity } from "@/app/actions/deletions";
import Avatar from "@/components/Avatar";
import { StatusGlyph } from "@/components/StatusGlyph";
import SelectMenu, { type SelectOption } from "@/components/SelectMenu";
import ExportReportModal from "@/components/ExportReportModal";
import StaggerIn from "@/components/motion/StaggerIn";
import {
  AlertIcon,
  BoardViewIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LinkIcon,
  ListViewIcon,
  LockIcon,
  NoteIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  TrashIcon,
} from "@/components/Icons";

const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "done"];
const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};
const STATUS_DOT: Record<TaskStatus, string> = {
  todo: "#6b8178",
  in_progress: "#12907e",
  done: "#149a6c",
};

const PRIORITY_STYLE: Record<Priority, string> = {
  low: "bg-[var(--ta-todo-wash)] text-[var(--ta-ink-secondary)]",
  medium: "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]",
  high: "bg-[var(--ta-warn-wash)] text-[var(--ta-warn)]",
  urgent: "bg-[var(--ta-blocked-wash)] text-[var(--ta-blocked)]",
};

const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};
const PRIORITY_DOT: Record<Priority, string> = {
  low: "#6b8178",
  medium: "#12907e",
  high: "#dd7f26",
  urgent: "#d92d20",
};

const STATUS_SELECT_OPTIONS: SelectOption[] = STATUS_ORDER.map((s) => ({
  value: s,
  label: STATUS_LABEL[s],
  dotColor: STATUS_DOT[s],
}));

const PRIORITY_FORM_OPTIONS: SelectOption[] = (["low", "medium", "high", "urgent"] as Priority[]).map(
  (p) => ({
    value: p,
    label: PRIORITY_LABEL[p],
    dotColor: PRIORITY_DOT[p],
  })
);

const ESTIMATE_PRESETS = [
  { label: "15m", value: "15", unit: "minutes" },
  { label: "30m", value: "30", unit: "minutes" },
  { label: "1h", value: "1", unit: "hours" },
  { label: "2h", value: "2", unit: "hours" },
  { label: "4h", value: "4", unit: "hours" },
] as const;

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "-";
  try {
    const hasTime = dueDate.includes("T");
    return format(parseISO(dueDate), hasTime ? "d MMM yyyy, h:mm a" : "d MMM yyyy");
  } catch {
    return dueDate;
  }
}

function isTaskOverdue(task: Task): boolean {
  // Same IST-anchored rule the AI report uses, so a task's overdue state
  // never disagrees between the board and the Reports feature.
  return deadlineState(task, new Date()) === "overdue";
}

function formatLinkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "";
    const combined = `${parsed.hostname.replace(/^www\./, "")}${path}`;
    return combined.length > 36 ? `${combined.slice(0, 34)}...` : combined;
  } catch {
    return url.length > 36 ? `${url.slice(0, 34)}...` : url;
  }
}

function CompletionDetailsEditor({
  task,
  onClose,
}: {
  task: Task;
  onClose: () => void;
}) {
  const [links, setLinks] = useState<string[]>(
    task.completion_links.length > 0 ? [...task.completion_links] : [""]
  );
  const [note, setNote] = useState<string>(task.completion_note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateLink(index: number, val: string) {
    setLinks((prev) => prev.map((item, idx) => (idx === index ? val : item)));
  }

  function removeLink(index: number) {
    setLinks((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      return next.length > 0 ? next : [""];
    });
  }

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const res = await saveTaskCompletionDetails(task.id, links, note);
      if (res?.error) {
        setError(res.error);
      } else {
        onClose();
      }
    });
  }

  return (
    <div className="mt-2.5 rounded-xl border border-[var(--ta-border)] bg-[var(--ta-canvas)] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ta-ink)]">
          Completion links &amp; note
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close completion editor"
          className="p-0.5 text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)] cursor-pointer"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-[var(--ta-ink-muted)]">
          Deliverable / Reference Links
        </label>
        {links.map((link, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0 flex items-center gap-2 h-8 rounded-lg border border-[var(--ta-border-strong)] bg-[var(--ta-surface)] hover:border-[var(--ta-ink-muted)] focus-within:border-[var(--ta-brand)] focus-within:ring-2 focus-within:ring-[var(--ta-brand)]/15 px-2.5 transition-colors">
              <LinkIcon className="h-3.5 w-3.5 text-[var(--ta-ink-muted)] shrink-0" />
              <input
                type="url"
                value={link}
                onChange={(e) => updateLink(idx, e.target.value)}
                placeholder="https://docs.google.com/..."
                aria-label={`Completion link ${idx + 1}`}
                className="flex-1 min-w-0 h-full bg-transparent text-base sm:text-xs text-[var(--ta-ink)] placeholder:text-[var(--ta-ink-muted)] focus:outline-none"
              />
            </div>
            {(links.length > 1 || link.trim() !== "") && (
              <button
                type="button"
                onClick={() => removeLink(idx)}
                aria-label={`Remove link ${idx + 1}`}
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-muted)] hover:text-[var(--ta-blocked)] hover:border-[var(--ta-blocked-border)] transition-colors cursor-pointer shrink-0"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setLinks((prev) => [...prev, ""])}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ta-brand)] hover:underline cursor-pointer pt-0.5"
        >
          <PlusIcon className="h-3 w-3" />
          <span>Add another link</span>
        </button>
      </div>

      <div>
        <label
          htmlFor={`note-${task.id}`}
          className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
        >
          Short note
        </label>
        <textarea
          id={`note-${task.id}`}
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Summary of what was shipped or updated..."
          className="w-full rounded-lg border border-[var(--ta-border-strong)] bg-[var(--ta-surface)] px-2.5 py-1.5 text-base sm:text-xs text-[var(--ta-ink)] placeholder:text-[var(--ta-ink-muted)] focus:outline-none focus:border-[var(--ta-brand)] focus:ring-2 focus:ring-[var(--ta-brand)]/15 resize-y"
        />
      </div>

      {error && (
        <p role="alert" className="text-[11px] text-[var(--ta-blocked)]">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="rounded-lg bg-[var(--ta-brand)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] disabled:opacity-60 cursor-pointer"
        >
          {isPending ? "Saving..." : "Save details"}
        </button>
      </div>
    </div>
  );
}

function TaskCompletionSection({
  task,
  locked,
  isEditing,
  onStartEdit,
  onCloseEdit,
}: {
  task: Task;
  locked: boolean;
  isEditing: boolean;
  onStartEdit: () => void;
  onCloseEdit: () => void;
}) {
  const hasLinks = task.completion_links && task.completion_links.length > 0;
  const hasNote = Boolean(task.completion_note && task.completion_note.trim() !== "");
  const isDone = task.status === "done";

  if (!isDone && !hasLinks && !hasNote && !isEditing) {
    return null;
  }

  return (
    <div className="pt-2 border-t border-[var(--ta-border-subtle)] space-y-2">
      {hasLinks && (
        <div className="flex flex-wrap gap-1.5">
          {task.completion_links.map((url, idx) => (
            <a
              key={`${url}-${idx}`}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--ta-border)] bg-[var(--ta-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--ta-brand)] hover:border-[var(--ta-brand)]/40 hover:bg-[var(--ta-brand-wash)]/50 transition-colors max-w-full"
            >
              <LinkIcon className="h-3 w-3 shrink-0" />
              <span className="truncate">{formatLinkLabel(url)}</span>
              <ExternalLinkIcon className="h-2.5 w-2.5 shrink-0 opacity-75" />
            </a>
          ))}
        </div>
      )}

      {hasNote && (
        <div className="flex items-start gap-1.5 rounded-lg bg-[var(--ta-surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--ta-ink-secondary)]">
          <NoteIcon className="h-3.5 w-3.5 text-[var(--ta-ink-muted)] shrink-0 mt-0.5" />
          <p className="break-words leading-relaxed">{task.completion_note}</p>
        </div>
      )}

      {isEditing ? (
        <CompletionDetailsEditor task={task} onClose={onCloseEdit} />
      ) : (
        isDone &&
        !locked && (
          <button
            type="button"
            onClick={onStartEdit}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ta-brand)] hover:underline cursor-pointer"
          >
            <LinkIcon className="h-3 w-3" />
            <span>{hasLinks || hasNote ? "Edit links & note" : "Add completion link & note"}</span>
          </button>
        )
      )}
    </div>
  );
}

function DeleteTaskButton({
  task,
  compact = false,
}: {
  task: Task;
  compact?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        disabled={isPending}
        aria-label={`Delete ${task.title}`}
        title={error || `Delete ${task.title}`}
        onClick={() => {
          if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
          setError(null);
          startTransition(async () => {
            try {
              const result = await deleteTask(task.id);
              if (result.error) setError(result.error);
            } catch {
              setError("Could not delete task. Please try again.");
            }
          });
        }}
        className={`task-delete inline-flex items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-blocked-wash)] hover:text-[var(--ta-blocked)] disabled:opacity-50 cursor-pointer ${
          compact ? "h-7 w-7" : "h-8 w-8"
        }`}
      >
        <TrashIcon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>
    </span>
  );
}

function TaskStatusSelect({
  task,
  locked,
  lockReason,
  fullWidth = false,
  onMarkedDone,
}: {
  task: Task;
  locked: boolean;
  lockReason?: string;
  fullWidth?: boolean;
  onMarkedDone?: () => void;
}) {
  const [value, setValue] = useState<TaskStatus>(task.status);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [justCompleted, setJustCompleted] = useState(false);

  const [prevStatus, setPrevStatus] = useState(task.status);
  if (task.status !== prevStatus) {
    setPrevStatus(task.status);
    setValue(task.status);
  }

  function handleChange(next: TaskStatus) {
    const previous = value;
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await updateTaskStatus(task.id, next);
      if (result?.error) {
        setValue(previous);
        setError(result.error);
      } else if (next === "done") {
        setJustCompleted(true);
        setTimeout(() => setJustCompleted(false), 600);
        onMarkedDone?.();
      }
    });
  }

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <div className={fullWidth ? "flex-1 min-w-0" : "w-[144px]"}>
          <SelectMenu
            ariaLabel={`Status for ${task.title}`}
            value={value}
            onChange={(next) => handleChange(next as TaskStatus)}
            options={STATUS_SELECT_OPTIONS}
            disabled={isPending || locked}
            title={locked ? lockReason : undefined}
            size={fullWidth ? "md" : "sm"}
          />
        </div>

        {locked && (
          <span title={lockReason} className="text-[var(--ta-ink-muted)] shrink-0">
            <LockIcon />
            <span className="sr-only">View-only task</span>
          </span>
        )}

        {justCompleted && (
          <span aria-hidden="true" className="done-check text-[var(--ta-done)] shrink-0">
            <CheckIcon className="h-4 w-4" />
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-[var(--ta-blocked)] max-w-[14rem]">
          {error}
        </p>
      )}
    </div>
  );
}

function getLockState(task: Task, me: Profile): { locked: boolean; reason?: string } {
  if (me.role === "worker" && task.assigned_to !== me.id) {
    return {
      locked: true,
      reason: "Only the assignee can update this task.",
    };
  }
  if (me.role === "tl" && task.is_self_assigned && task.assignee?.role === "worker") {
    return {
      locked: true,
      reason: "Employee self-assigned task: only the employee or Owner/Manager can update it.",
    };
  }
  if (task.is_self_assigned && task.assignee?.role === "tl" && me.role !== "owner_manager") {
    return {
      locked: true,
      reason: "Only an Owner/Manager can update a Team Lead's self-assigned task.",
    };
  }
  return { locked: false };
}

export default function TaskBoard({
  deletionActivity,
  me,
  teammates,
  tasks,
  templates = [],
  savedFilters = [],
}: {
  me: Profile;
  deletionActivity?: DeletionActivity;
  teammates: Profile[];
  tasks: Task[];
  templates?: TaskTemplate[];
  savedFilters?: SavedFilter[];
}) {
  const router = useRouter();
  const isLeadOrManager = me.role === "tl" || me.role === "owner_manager";
  const [viewMode, setViewMode] = useState<"list" | "board" | "calendar">(isLeadOrManager ? "board" : "list");
  const [showDeletions, setShowDeletions] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  const [editingCompletionId, setEditingCompletionId] = useState<string | null>(null);

  const [newAssignee, setNewAssignee] = useState<string>(me.id);
  const [newPriority, setNewPriority] = useState<Priority>("medium");
  const [estimateValue, setEstimateValue] = useState("");
  const [estimateUnit, setEstimateUnit] = useState<"hours" | "minutes">("hours");

  const [searchQuery, setSearchQuery] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState<"all" | "assigned_to_me" | "assigned_by_me">("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | Priority>("all");

  // Upgrade features: detail modal, bulk selection, AI draft, create-form fields, calendar.
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [bulkPriority, setBulkPriority] = useState<string>("");
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showAiDraft, setShowAiDraft] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newLabels, setNewLabels] = useState("");
  const [newChecklist, setNewChecklist] = useState("");
  const [newRecurring, setNewRecurring] = useState<string>("");
  const [newDue, setNewDue] = useState("");
  const [templateId, setTemplateId] = useState<string>("");
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const detailTask = detailTaskId ? tasks.find((t) => t.id === detailTaskId) ?? null : null;

  const assigneeFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "All teammates" },
      ...teammates.map((t) => ({
        value: t.id,
        label: `${t.name}${t.id === me.id ? " (myself)" : ""}`,
        hint: t.job_title || roleLabel(t.role),
      })),
    ],
    [teammates, me.id]
  );

  const priorityFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "All priorities" },
      ...PRIORITY_FORM_OPTIONS.slice().reverse(),
    ],
    []
  );

  const assignmentFilterOptions: SelectOption[] = useMemo(
    () => [
      { value: "all", label: "All assignments" },
      { value: "assigned_to_me", label: "Assigned to me" },
      { value: "assigned_by_me", label: "Assigned by me" },
    ],
    []
  );

  const assignTargetOptions: SelectOption[] = useMemo(
    () =>
      teammates
        .filter((t) => me.role !== "worker" || t.role === "worker")
        .map((t) => ({
        value: t.id,
        label: `${t.name}${t.id === me.id ? " (myself)" : ""}`,
        hint: t.job_title || roleLabel(t.role),
      })),
    [teammates, me.id, me.role]
  );

  const statusTotals = useMemo(() => {
    const counts = new Map<TaskStatus, number>();
    STATUS_ORDER.forEach((s) => counts.set(s, 0));
    tasks.forEach((t) => counts.set(t.status, (counts.get(t.status) || 0) + 1));
    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (assignmentFilter === "assigned_to_me" && t.assigned_to !== me.id) return false;
      if (assignmentFilter === "assigned_by_me" && t.assigned_by !== me.id) return false;
      if (assigneeFilter !== "all" && t.assigned_to !== assigneeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (!q) return true;
      const assigneeName = t.assignee?.name?.toLowerCase() ?? "";
      const assignerName = t.is_self_assigned ? "self" : t.assigner?.name?.toLowerCase() ?? "";
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false) ||
        t.labels.some((l) => l.toLowerCase().includes(q)) ||
        assigneeName.includes(q) ||
        assignerName.includes(q)
      );
    });
  }, [tasks, searchQuery, assignmentFilter, assigneeFilter, statusFilter, priorityFilter, me.id]);

  const grouped = useMemo(() => {
    const map = new Map<TaskStatus, Task[]>();
    STATUS_ORDER.forEach((s) => map.set(s, []));
    filteredTasks.forEach((t) => map.get(t.status)?.push(t));
    return map;
  }, [filteredTasks]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    assignmentFilter !== "all" ||
    assigneeFilter !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all";

  function clearFilters() {
    setSearchQuery("");
    setAssignmentFilter("all");
    setAssigneeFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
  }

  const calendarData = useMemo(() => {
    const { y, m } = calendarCursor;
    const first = new Date(y, m, 1);
    const offset = first.getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const byDay = new Map<string, Task[]>();
    for (const t of filteredTasks) {
      if (!t.due_date) continue;
      const key = t.due_date.slice(0, 10);
      const arr = byDay.get(key) ?? [];
      arr.push(t);
      byDay.set(key, arr);
    }
    const cells: (number | null)[] = [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ];
    return { cells, byDay, label: format(first, "MMMM yyyy") };
  }, [calendarCursor, filteredTasks]);

  function toggleSelected(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function applyBulk() {
    if (!selectedIds.size || bulkBusy) return;
    setBulkBusy(true);
    setBulkMsg(null);
    const res = await bulkUpdateTasks([...selectedIds], {
      status: bulkStatus ? (bulkStatus as TaskStatus) : undefined,
      priority: bulkPriority ? (bulkPriority as Priority) : undefined,
    });
    setBulkBusy(false);
    if ("error" in res && res.error) {
      setBulkMsg(res.error);
      return;
    }
    setBulkMsg(`${"updated" in res ? res.updated : 0} updated${"skipped" in res && res.skipped ? `, ${res.skipped} skipped (not permitted)` : ""}.`);
    setSelectedIds(new Set());
    router.refresh();
  }

  function exportFilteredCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Title", "Status", "Priority", "Assignee", "Assigned By", "Due", "Estimate (minutes)", "Labels", "Created"],
      ...filteredTasks.map((t) => [
        t.title, t.status, t.priority, t.assignee?.name || "", t.is_self_assigned ? "Self" : t.assigner?.name || "",
        t.due_date || "", t.estimated_minutes ?? "", t.labels.join("; "), t.created_at.slice(0, 10),
      ]),
    ];
    const csv = rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `plano-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function applyTemplateById(id: string) {
    setTemplateId(id);
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    setNewTitle(t.payload.title);
    setNewDescription(t.payload.description);
    setNewLabels(t.payload.labels.join(", "));
    setNewChecklist(t.payload.checklist.join("\n"));
    setNewPriority(t.payload.priority);
    setNewRecurring(t.payload.recurring ?? "");
    if (t.payload.estimated_minutes != null) {
      if (t.payload.estimated_minutes % 60 === 0) {
        setEstimateValue(String(t.payload.estimated_minutes / 60));
        setEstimateUnit("hours");
      } else {
        setEstimateValue(String(t.payload.estimated_minutes));
        setEstimateUnit("minutes");
      }
    }
  }

  async function saveCurrentAsTemplate() {
    const name = window.prompt("Template name:");
    if (!name?.trim()) return;
    const payload = {
      title: newTitle,
      description: newDescription,
      labels: newLabels.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5),
      checklist: newChecklist.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 20),
      priority: newPriority,
      estimated_minutes: estimateValue ? Math.round(parseFloat(estimateValue) * (estimateUnit === "hours" ? 60 : 1)) : null,
      recurring: newRecurring || null,
    };
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("scope", "personal");
    fd.set("payload", JSON.stringify(payload));
    const res = await saveTemplate(fd);
    if ("error" in res && res.error) setError(res.error);
    else router.refresh();
  }

  async function saveCurrentFilter() {
    const name = window.prompt("Name this saved view:");
    if (!name?.trim()) return;
    const res = await saveSavedFilter(name.trim(), {
      q: searchQuery, assignment: assignmentFilter, assignee: assigneeFilter,
      status: statusFilter, priority: priorityFilter, view: viewMode,
    });
    if ("error" in res && res.error) setError(res.error);
    else router.refresh();
  }

  function applySavedFilter(f: SavedFilter) {
    setSearchQuery(f.filters.q);
    setAssignmentFilter(f.filters.assignment as typeof assignmentFilter);
    setAssigneeFilter(f.filters.assignee);
    setStatusFilter(f.filters.status as typeof statusFilter);
    setPriorityFilter(f.filters.priority as typeof priorityFilter);
    if (f.filters.view === "list" || f.filters.view === "board" || f.filters.view === "calendar") {
      setViewMode(f.filters.view);
    }
  }

  function applyAiDraft(draft: TaskDraft & { checklistText: string }) {
    setNewTitle(draft.title);
    setNewDescription(draft.description);
    setNewPriority(draft.priority);
    if (teammates.some((t) => t.id === draft.assigneeId)) setNewAssignee(draft.assigneeId);
    setNewDue(draft.dueDate ? draft.dueDate.slice(0, 16) : "");
    if (draft.estimatedMinutes != null) {
      if (draft.estimatedMinutes % 60 === 0) {
        setEstimateValue(String(draft.estimatedMinutes / 60));
        setEstimateUnit("hours");
      } else {
        setEstimateValue(String(draft.estimatedMinutes));
        setEstimateUnit("minutes");
      }
    }
    if (draft.checklistText.trim()) setNewChecklist(draft.checklistText);
    setShowAiDraft(false);
    setShowForm(true);
  }

  const canAssignToOthers =
    me.role === "tl" ||
    me.role === "owner_manager" ||
    (me.role === "worker" && me.can_assign_others);

  async function handleCreate(formData: FormData) {
    if (isCreating) return;
    setIsCreating(true);
    setError(null);
    const result = await createTask(formData);
    if (result?.error) {
      setError(result.error);
      setIsCreating(false);
    } else {
      setShowForm(false);
      setIsCreating(false);
      setNewAssignee(me.id);
      setNewPriority("medium");
      setEstimateValue("");
      setEstimateUnit("hours");
      setNewTitle("");
      setNewDescription("");
      setNewLabels("");
      setNewChecklist("");
      setNewRecurring("");
      setNewDue("");
      setTemplateId("");
      if (result.id) {
        setJustCreatedId(result.id);
        setTimeout(() => setJustCreatedId(null), 1800);
      }
    }
  }

  return (
    <section aria-labelledby="tasks-heading" className="task-workspace space-y-4">
      {/* Toolbar */}
      <div className="task-toolbar ta-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 id="tasks-heading" className="text-base sm:text-lg font-semibold text-[var(--ta-ink)]">
              Task Queue
            </h2>
            <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--ta-ink-secondary)]">
              {tasks.length} total
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tasks.length > 0 && (
              <div
                role="group"
                aria-label="View mode"
                className="inline-flex h-9 items-center rounded-full bg-[var(--ta-surface-subtle)] p-1"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("board")}
                  aria-pressed={viewMode === "board"}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all cursor-pointer ${
                    viewMode === "board"
                      ? "bg-[var(--ta-dark-panel)] text-[var(--ta-mint-bright)] shadow-sm"
                      : "text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <BoardViewIcon className="h-3.5 w-3.5" />
                  <span>Kanban</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all cursor-pointer ${
                    viewMode === "list"
                      ? "bg-[var(--ta-dark-panel)] text-[var(--ta-mint-bright)] shadow-sm"
                      : "text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <ListViewIcon className="h-3.5 w-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("calendar")}
                  aria-pressed={viewMode === "calendar"}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all cursor-pointer ${
                    viewMode === "calendar"
                      ? "bg-[var(--ta-dark-panel)] text-[var(--ta-mint-bright)] shadow-sm"
                      : "text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>Calendar</span>
                </button>
              </div>
            )}

            {isLeadOrManager && deletionActivity && (
              <button
                type="button"
                aria-expanded={showDeletions}
                aria-controls="deleted-task-activity"
                onClick={() => setShowDeletions((value) => !value)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  showDeletions
                    ? "border-[var(--ta-brand)]/40 bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                    : "border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)]"
                }`}
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Deleted tasks</span>
                <span className="tabular-nums opacity-75">({deletionActivity.total})</span>
              </button>
            )}
            {!isLeadOrManager && tasks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                <span>Export Report</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAiDraft(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ta-brand-border)] bg-[var(--ta-brand-wash)] px-3.5 text-xs font-semibold text-[var(--ta-brand)] transition-colors hover:bg-[var(--ta-surface-hover)] cursor-pointer"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Describe with AI</span>
            </button>
            {tasks.length > 0 && (
              <button
                type="button"
                onClick={exportFilteredCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3 text-xs font-medium text-[var(--ta-ink-secondary)] transition-colors hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] cursor-pointer"
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowForm((s) => !s);
                setError(null);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                showForm
                  ? "border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
                  : "bg-[var(--ta-brand)] text-white hover:bg-[var(--ta-brand-hover)]"
              }`}
            >
              {showForm ? (
                <>
                  <CloseIcon className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </>
              ) : (
                <>
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>New Task</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        {tasks.length > 0 && (
          <div className="space-y-3 pt-1 border-t border-[var(--ta-border-subtle)]">
            <div className="task-search-row flex flex-col sm:flex-row gap-3 sm:justify-between pt-2">
              <div className="flex-1 min-w-0 flex items-center gap-2.5 h-10 rounded-full border border-[var(--ta-border-strong)] bg-[var(--ta-surface)] hover:border-[var(--ta-ink-muted)] focus-within:border-[var(--ta-brand)] focus-within:ring-2 focus-within:ring-[var(--ta-brand)]/15 px-3 transition-colors">
                <label htmlFor="task-search" className="sr-only">
                  Search tasks
                </label>
                <SearchIcon className="h-4 w-4 text-[var(--ta-ink-muted)] shrink-0" />
                <input
                  id="task-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by task, assignee, or assigner..."
                  className="flex-1 min-w-0 h-full bg-transparent text-base sm:text-sm text-[var(--ta-ink)] placeholder:text-[var(--ta-ink-muted)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="p-1 text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)] cursor-pointer shrink-0"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="task-filter-controls flex flex-wrap items-center gap-2.5">
                <div className="min-w-[165px]">
                  <label htmlFor="task-assignment-filter" className="task-filter-label">
                    Filter by assignment direction
                  </label>
                  <SelectMenu
                    id="task-assignment-filter"
                    ariaLabel="Filter by assignment direction"
                    value={assignmentFilter}
                    onChange={(v) => setAssignmentFilter(v as typeof assignmentFilter)}
                    options={assignmentFilterOptions}
                  />
                </div>
                {teammates.length > 0 && (
                  <div className="min-w-[185px]">
                    <label htmlFor="task-assignee-filter" className="task-filter-label">
                      Filter by assignee
                    </label>
                    <SelectMenu
                      id="task-assignee-filter"
                      ariaLabel="Filter by assignee"
                      value={assigneeFilter}
                      onChange={setAssigneeFilter}
                      options={assigneeFilterOptions}
                    />
                  </div>
                )}

                <div className="min-w-[165px]">
                  <label htmlFor="task-priority-filter" className="task-filter-label">
                    Filter by priority
                  </label>
                  <SelectMenu
                    id="task-priority-filter"
                    ariaLabel="Filter by priority"
                    value={priorityFilter}
                    onChange={(v) => setPriorityFilter(v as "all" | Priority)}
                    options={priorityFilterOptions}
                  />
                </div>
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter by status"
            >
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                aria-pressed={statusFilter === "all"}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === "all"
                    ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                    : "bg-[var(--ta-canvas)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
                }`}
              >
                All <span className="font-mono tabular-nums ml-1 opacity-80">{tasks.length}</span>
              </button>
              {STATUS_ORDER.map((status) => {
                const count = statusTotals.get(status) || 0;
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                        : "bg-[var(--ta-canvas)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
                    }`}
                  >
                    <StatusGlyph status={status} className="h-3.5 w-3.5" />
                    <span>{STATUS_LABEL[status]}</span>
                    <span className="font-mono tabular-nums opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Saved filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              {savedFilters.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--ta-surface-subtle)] py-1 pl-3 pr-1 text-xs font-medium text-[var(--ta-ink-secondary)]">
                  <button type="button" onClick={() => applySavedFilter(f)} className="cursor-pointer hover:text-[var(--ta-ink)]">
                    {f.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved filter ${f.name}`}
                    onClick={async () => { await deleteSavedFilter(f.id); router.refresh(); }}
                    className="rounded-full p-0.5 text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface)] cursor-pointer"
                  >
                    <CloseIcon className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() => void saveCurrentFilter()}
                className="rounded-full border border-dashed border-[var(--ta-border-strong)] px-3 py-1 text-xs font-medium text-[var(--ta-ink-muted)] transition-colors hover:text-[var(--ta-ink)] cursor-pointer"
              >
                Save current view
              </button>
            </div>

            {/* Bulk actions (list view selection) */}
            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--ta-brand-border)] bg-[var(--ta-brand-wash)] px-3.5 py-2.5">
                <span className="text-xs font-semibold text-[var(--ta-brand)]">{selectedIds.size} selected</span>
                <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="h-8 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-2 text-xs" aria-label="Bulk status">
                  <option value="">Status…</option>
                  {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                <select value={bulkPriority} onChange={(e) => setBulkPriority(e.target.value)} className="h-8 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-2 text-xs" aria-label="Bulk priority">
                  <option value="">Priority…</option>
                  {PRIORITY_FORM_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <button type="button" disabled={bulkBusy || (!bulkStatus && !bulkPriority)} onClick={() => void applyBulk()} className="rounded-full bg-[var(--ta-brand)] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer">
                  {bulkBusy ? "Applying…" : "Apply to selected"}
                </button>
                <button type="button" onClick={() => setSelectedIds(new Set())} className="text-xs font-medium text-[var(--ta-brand)] cursor-pointer">
                  Clear selection
                </button>
                {bulkMsg && <span className="w-full text-xs text-[var(--ta-ink-secondary)]" role="status">{bulkMsg}</span>}
              </div>
            )}
          </div>
        )}
      </div>

      {showDeletions && deletionActivity && <DeletedTasksPanel key={String(deletionActivity.total) + (deletionActivity.items[0]?.id ?? "")} initial={deletionActivity} onClose={() => setShowDeletions(false)} />}

      {/* Inline Task Creator */}
      {showForm && (
        <form action={handleCreate} className="ta-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ta-border-subtle)]">
            <h3 className="text-base font-semibold text-[var(--ta-ink)]">Create a New Task</h3>
            {!canAssignToOthers && (
              <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-xs text-[var(--ta-ink-muted)]">
                Self-assignment only
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {templates.length > 0 && (
              <div className="min-w-[200px] flex-1 sm:flex-none">
                <label htmlFor="task-template" className="sr-only">Apply a template</label>
                <select
                  id="task-template"
                  value={templateId}
                  onChange={(e) => applyTemplateById(e.target.value)}
                  className="ta-input h-9 w-full text-sm sm:w-56"
                >
                  <option value="">Apply a template…</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}{t.scope === "team" ? " (team)" : ""}</option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={() => void saveCurrentAsTemplate()}
              className="rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
            >
              Save form as template
            </button>
            <button
              type="button"
              onClick={() => setShowAiDraft(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ta-brand-border)] bg-[var(--ta-brand-wash)] px-3.5 py-2 text-xs font-semibold text-[var(--ta-brand)] cursor-pointer"
            >
              <SparklesIcon className="h-3.5 w-3.5" /> Draft with AI instead
            </button>
          </div>

          <div>
            <label
              htmlFor="new-task-title"
              className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
            >
              Task name
            </label>
            <input
              id="new-task-title"
              name="title"
              required
              maxLength={200}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Fix broken internal links on blog"
              className="ta-input text-base sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="new-task-description" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="new-task-description"
              name="description"
              rows={3}
              maxLength={2000}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Context, acceptance criteria, links…"
              className="ta-input h-auto resize-y py-2.5 text-base sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-task-labels" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
                Labels (comma separated, max 5)
              </label>
              <input
                id="new-task-labels"
                name="labels"
                value={newLabels}
                onChange={(e) => setNewLabels(e.target.value)}
                placeholder="seo, urgent-fix"
                className="ta-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-task-recurring" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
                Repeat
              </label>
              <select
                id="new-task-recurring"
                name="recurring"
                value={newRecurring}
                onChange={(e) => setNewRecurring(e.target.value)}
                className="ta-input text-base sm:text-sm"
              >
                <option value="">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-task-checklist" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
              Checklist (optional, one item per line)
            </label>
            <textarea
              id="new-task-checklist"
              name="checklist"
              rows={3}
              value={newChecklist}
              onChange={(e) => setNewChecklist(e.target.value)}
              placeholder={"Audit current state\nFix and verify"}
              className="ta-input h-auto resize-y py-2.5 font-mono text-sm"
            />
          </div>

          {tasks.length > 0 && (
            <div>
              <label htmlFor="new-task-dependencies" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
                Depends on (hold Ctrl/Cmd to select multiple)
              </label>
              <select id="new-task-dependencies" name="dependencies" multiple size={4} className="ta-input h-auto py-2 text-sm">
                {tasks
                  .filter((t) => t.status !== "done")
                  .slice(0, 30)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.assignee?.name || "Unassigned"}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="new-task-assignee"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                {canAssignToOthers ? "Assign to" : "Assigned to"}
              </label>
              {canAssignToOthers ? (
                <SelectMenu
                  id="new-task-assignee"
                  name="assigned_to"
                  value={newAssignee}
                  onChange={setNewAssignee}
                  options={assignTargetOptions}
                />
              ) : (
                <input
                  id="new-task-assignee"
                  disabled
                  value={`${me.name} (yourself)`}
                  className="ta-input text-base sm:text-sm"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="new-task-priority"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Priority
              </label>
              <SelectMenu
                id="new-task-priority"
                name="priority"
                value={newPriority}
                onChange={(v) => setNewPriority(v as Priority)}
                options={PRIORITY_FORM_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="new-task-estimate-value"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Estimated time
              </label>
              <div className="flex items-center h-10 rounded-lg border border-[var(--ta-border-strong)] bg-[var(--ta-surface)] focus-within:border-[var(--ta-brand)] focus-within:ring-2 focus-within:ring-[var(--ta-brand)]/15 overflow-hidden transition-colors">
                <input
                  id="new-task-estimate-value"
                  name="estimate_value"
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={estimateValue}
                  onChange={(e) => setEstimateValue(e.target.value)}
                  placeholder="e.g. 2"
                  className="flex-1 min-w-0 h-full bg-transparent px-3 text-base sm:text-sm font-mono tabular-nums text-[var(--ta-ink)] placeholder:text-[var(--ta-ink-muted)] focus:outline-none"
                />
                <input type="hidden" name="estimate_unit" value={estimateUnit} />
                <div
                  role="group"
                  aria-label="Estimated time unit"
                  className="flex items-center gap-0.5 rounded-md bg-[var(--ta-surface-subtle)] p-0.5 mr-1.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setEstimateUnit("hours")}
                    aria-pressed={estimateUnit === "hours"}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      estimateUnit === "hours"
                        ? "bg-[var(--ta-surface)] text-[var(--ta-ink)] shadow-xs"
                        : "text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
                    }`}
                  >
                    hrs
                  </button>
                  <button
                    type="button"
                    onClick={() => setEstimateUnit("minutes")}
                    aria-pressed={estimateUnit === "minutes"}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      estimateUnit === "minutes"
                        ? "bg-[var(--ta-surface)] text-[var(--ta-ink)] shadow-xs"
                        : "text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
                    }`}
                  >
                    min
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {ESTIMATE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setEstimateValue(preset.value);
                      setEstimateUnit(preset.unit);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-mono transition-colors cursor-pointer ${
                      estimateValue === preset.value && estimateUnit === preset.unit
                        ? "bg-[var(--ta-brand)] text-white"
                        : "bg-[var(--ta-surface-subtle)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-border)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="new-task-due"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Due date
              </label>
              <input
                id="new-task-due"
                type="datetime-local"
                name="due_date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="ta-input font-mono text-base sm:text-sm"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
            >
              <AlertIcon className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-xl bg-[var(--ta-brand)] text-white text-sm font-medium px-4 py-2 hover:bg-[var(--ta-brand-hover)] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isCreating ? "Creating..." : "Create Task"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] text-sm font-medium text-[var(--ta-ink-secondary)] px-4 py-2 hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* List View */}
      {viewMode === "list" && filteredTasks.length > 0 && (
        <div className="space-y-6">
          {STATUS_ORDER.map((status) => {
            const items = grouped.get(status) || [];
            if (items.length === 0) return null;
            return (
              <div key={status} className="space-y-2.5">
                <div className="flex items-center gap-2 px-1">
                  <StatusGlyph status={status} className="h-4 w-4" />
                  <h3 className="text-sm font-semibold text-[var(--ta-ink)]">
                    {STATUS_LABEL[status]}
                  </h3>
                  <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--ta-ink-secondary)]">
                    {items.length}
                  </span>
                </div>

                <div className="ta-card overflow-hidden">
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--ta-border)] bg-[var(--ta-surface)] text-left text-xs text-[var(--ta-ink-muted)]">
                          <th className="px-4 py-4 font-medium">
                            <input
                              type="checkbox"
                              aria-label="Select all filtered tasks"
                              checked={filteredTasks.length > 0 && filteredTasks.every((t) => selectedIds.has(t.id))}
                              onChange={(e) => setSelectedIds(e.target.checked ? new Set(filteredTasks.map((t) => t.id)) : new Set())}
                              className="h-4 w-4 accent-[#1fa97a]"
                            />
                          </th>
                          <th className="px-6 py-4 font-medium">Task name</th>
                          <th className="px-6 py-4 font-medium">Assignee</th>
                          <th className="px-6 py-4 font-medium">Assigned by</th>
                          <th className="px-6 py-4 font-medium">Priority</th>
                          <th className="px-6 py-4 font-medium text-right">Est. time</th>
                          <th className="px-6 py-4 font-medium text-right">Due</th>
                          <th className="px-6 py-4 font-medium">Status</th>
                          <th className="px-6 py-4 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ta-border-subtle)]">
                        {items.map((task) => {
                          const { locked, reason } = getLockState(task, me);
                          const overdue = isTaskOverdue(task);

                          return (
                            <tr
                              key={task.id}
                              className={`hover:bg-[var(--ta-surface-hover)] align-middle transition-colors ${
                                task.id === justCreatedId ? "row-arrive" : ""
                              }`}
                            >
                              <td className="px-4 py-4 align-middle">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${task.title} for bulk update`}
                                  checked={selectedIds.has(task.id)}
                                  onChange={(e) => toggleSelected(task.id, e.target.checked)}
                                  className="h-4 w-4 accent-[#1fa97a]"
                                />
                              </td>
                              <td className="px-6 py-4 text-[var(--ta-ink)] font-medium break-words max-w-[21rem]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span>{task.title}</span>
                                  <button
                                    type="button"
                                    onClick={() => setDetailTaskId(task.id)}
                                    className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ta-brand)] hover:bg-[var(--ta-brand-wash)] cursor-pointer"
                                  >
                                    Details
                                  </button>
                                  <TaskAgeBadge task={task} />
                                  {task.is_self_assigned && (
                                    <span className="inline-block rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ta-ink-secondary)] whitespace-nowrap">
                                      Self
                                    </span>
                                  )}
                                </div>
                                <div className="font-normal">
                                  <TaskCompletionSection
                                    task={task}
                                    locked={locked}
                                    isEditing={editingCompletionId === task.id}
                                    onStartEdit={() => setEditingCompletionId(task.id)}
                                    onCloseEdit={() => setEditingCompletionId(null)}
                                  />
                                </div>
                              </td>
                              <td className="px-6 py-4 text-[var(--ta-ink-secondary)]">
                                {task.assignee ? (
                                  <div className="flex items-center gap-3">
                                    <Avatar name={task.assignee.name} src={task.assignee.avatar_url} size="md" />
                                    <div className="min-w-0">
                                      <div className="truncate max-w-[10rem] font-medium text-[var(--ta-ink)]">
                                        {task.assignee.name}
                                      </div>
                                      <div className="text-xs text-[var(--ta-ink-muted)] truncate max-w-[10rem]">
                                        {task.assignee.job_title || roleLabel(task.assignee.role)}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  "-"
                                )}
                              </td>
                              <td className="px-6 py-4 text-[var(--ta-ink-secondary)] break-words max-w-[9rem]">
                                {task.is_self_assigned ? "Self" : task.assigner?.name || "-"}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${PRIORITY_STYLE[task.priority]}`}
                                >
                                  {PRIORITY_LABEL[task.priority]}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-mono text-xs tabular-nums text-[var(--ta-ink-secondary)] whitespace-nowrap">
                                {formatEstimatedTime(task.estimated_minutes)}
                              </td>
                              <td
                                className={`px-6 py-4 text-right whitespace-nowrap text-xs tabular-nums ${
                                  overdue
                                    ? "text-[var(--ta-blocked)] font-semibold"
                                    : "text-[var(--ta-ink-secondary)]"
                                }`}
                              >
                                {formatDueDate(task.due_date)}
                              </td>
                              <td className="px-6 py-4">
                                <TaskStatusSelect
                                  task={task}
                                  locked={locked}
                                  lockReason={reason}
                                  onMarkedDone={() => {
                                    if (!locked) setEditingCompletionId(task.id);
                                  }}
                                />
                              </td>
                              <td className="px-6 py-4 text-right whitespace-nowrap">
                                {task.assigned_by === me.id ? (
                                  <DeleteTaskButton task={task} />
                                ) : (
                                  <span className="text-xs text-[var(--ta-ink-muted)]">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <ul className="md:hidden divide-y divide-[var(--ta-border-subtle)]">
                    {items.map((task) => {
                      const { locked, reason } = getLockState(task, me);
                      const overdue = isTaskOverdue(task);

                      return (
                        <li
                          key={task.id}
                          className={`p-4 space-y-2.5 ${
                            task.id === justCreatedId ? "row-arrive" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-[var(--ta-ink)] break-words">
                              <input
                                type="checkbox"
                                aria-label={`Select ${task.title} for bulk update`}
                                checked={selectedIds.has(task.id)}
                                onChange={(e) => toggleSelected(task.id, e.target.checked)}
                                className="h-4 w-4 shrink-0 accent-[#1fa97a]"
                              />
                              <span>{task.title}</span>
                              <TaskAgeBadge task={task} />
                              {task.is_self_assigned && (
                                <span className="inline-block rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ta-ink-secondary)]">
                                  Self
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLE[task.priority]}`}
                              >
                                {PRIORITY_LABEL[task.priority]}
                              </span>
                              {task.assigned_by === me.id && <DeleteTaskButton task={task} compact />}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[var(--ta-ink-secondary)]">
                            <span className="inline-flex items-center gap-1.5">
                              {task.assignee && <Avatar name={task.assignee.name} src={task.assignee.avatar_url} size="xs" />}
                              <strong className="font-medium text-[var(--ta-ink)]">
                                {task.assignee?.name || "-"}
                              </strong>
                              <span>·</span>
                              <span>
                                Assigned by: {task.is_self_assigned ? "Self" : task.assigner?.name || "-"}
                              </span>
                            </span>
                            <div className="flex items-center gap-2.5 font-mono tabular-nums">
                              {task.estimated_minutes && (
                                <span className="inline-flex items-center gap-1 text-[var(--ta-ink-secondary)]">
                                  <ClockIcon className="h-3 w-3" />
                                  {formatEstimatedTime(task.estimated_minutes)}
                                </span>
                              )}
                              <span
                                className={
                                  overdue ? "text-[var(--ta-blocked)] font-semibold" : ""
                                }
                              >
                                Due: {formatDueDate(task.due_date)}
                              </span>
                            </div>
                          </div>

                          <TaskStatusSelect
                            task={task}
                            locked={locked}
                            lockReason={reason}
                            fullWidth
                            onMarkedDone={() => {
                              if (!locked) setEditingCompletionId(task.id);
                            }}
                          />

                          <TaskCompletionSection
                            task={task}
                            locked={locked}
                            isEditing={editingCompletionId === task.id}
                            onStartEdit={() => setEditingCompletionId(task.id)}
                            onCloseEdit={() => setEditingCompletionId(null)}
                          />

                          <button
                            type="button"
                            onClick={() => setDetailTaskId(task.id)}
                            className="w-full rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] py-2 text-xs font-semibold text-[var(--ta-brand)] transition-colors hover:bg-[var(--ta-brand-wash)] cursor-pointer"
                          >
                            Details, checklist & comments
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Kanban Board View */}
      {viewMode === "board" && filteredTasks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {STATUS_ORDER.map((status) => {
            const items = grouped.get(status) || [];
            return (
              <div
                key={status}
                className="task-lane rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface-subtle)]/75 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <StatusGlyph status={status} className="h-4 w-4" />
                    <h3 className="text-sm font-semibold text-[var(--ta-ink)]">
                      {STATUS_LABEL[status]}
                    </h3>
                  </div>
                  <span className="rounded-full bg-[var(--ta-surface)] border border-[var(--ta-border)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--ta-ink-secondary)]">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--ta-border-strong)] px-3 py-6 text-center text-xs text-[var(--ta-ink-muted)]">
                    No {STATUS_LABEL[status].toLowerCase()} tasks
                  </div>
                ) : (
                  <StaggerIn className="space-y-3">
                    {items.map((task) => {
                      const { locked, reason } = getLockState(task, me);
                      const overdue = isTaskOverdue(task);

                      return (
                        <article
                          key={task.id}
                          className={`task-item ta-card-md ta-card-interactive p-4 space-y-3 ${
                            task.id === justCreatedId ? "row-arrive" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${PRIORITY_STYLE[task.priority]}`}
                              >
                                {PRIORITY_LABEL[task.priority]}
                              </span>
                              <TaskAgeBadge task={task} />
                              {task.estimated_minutes && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-[11px] font-mono tabular-nums text-[var(--ta-ink-secondary)]">
                                  <ClockIcon className="h-3 w-3" />
                                  {formatEstimatedTime(task.estimated_minutes)}
                                </span>
                              )}
                              {task.is_self_assigned && (
                                <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ta-ink-secondary)]">
                                  Self
                                </span>
                              )}
                            </div>
                            {task.assigned_by === me.id && <DeleteTaskButton task={task} compact />}
                          </div>

                          <p className="text-sm font-semibold text-[var(--ta-ink)] leading-snug break-words">
                            {task.title}
                          </p>

                          {(task.labels.length > 0 || task.checklist.length > 0 || task.dependencies.length > 0) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {task.labels.map((l) => (
                                <span key={l} className="rounded-full bg-[var(--ta-brand-wash)] px-2 py-0.5 text-[10px] font-medium text-[var(--ta-brand)]">{l}</span>
                              ))}
                              {task.checklist.length > 0 && (
                                <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--ta-ink-secondary)]">
                                  {task.checklist.filter((c) => c.done).length}/{task.checklist.length} checklist
                                </span>
                              )}
                              {task.dependencies.length > 0 && (
                                <span className="rounded-full bg-[var(--ta-warn-wash)] px-2 py-0.5 text-[10px] font-medium text-[var(--ta-warn)]">
                                  Waiting on {task.dependencies.filter((d) => tasks.find((x) => x.id === d)?.status !== "done").length} task(s)
                                </span>
                              )}
                              {task.recurring && (
                                <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--ta-ink-secondary)]">Repeats {task.recurring}</span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ta-ink-secondary)] pt-2.5 border-t border-[var(--ta-border-subtle)]">
                            <div className="flex items-center gap-2 min-w-0">
                              {task.assignee && <Avatar name={task.assignee.name} src={task.assignee.avatar_url} size="xs" />}
                              <div className="min-w-0">
                                <div className="truncate font-medium text-[var(--ta-ink)]">
                                  {task.assignee?.name || "-"}
                                </div>
                                {task.assignee?.job_title && (
                                  <div className="text-[11px] text-[var(--ta-ink-muted)] truncate">
                                    {task.assignee.job_title}
                                  </div>
                                )}
                              </div>
                            </div>
                            <span
                              className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                overdue ? "text-[var(--ta-blocked)] font-semibold" : ""
                              }`}
                            >
                              {formatDueDate(task.due_date)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--ta-ink-muted)]">
                            Assigned by: {task.is_self_assigned ? "Self" : task.assigner?.name || "Unknown"}
                          </p>

                          <TaskStatusSelect
                            task={task}
                            locked={locked}
                            lockReason={reason}
                            fullWidth
                            onMarkedDone={() => {
                              if (!locked) setEditingCompletionId(task.id);
                            }}
                          />

                          <TaskCompletionSection
                            task={task}
                            locked={locked}
                            isEditing={editingCompletionId === task.id}
                            onStartEdit={() => setEditingCompletionId(task.id)}
                            onCloseEdit={() => setEditingCompletionId(null)}
                          />

                          <button
                            type="button"
                            onClick={() => setDetailTaskId(task.id)}
                            className="w-full rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] py-2 text-xs font-semibold text-[var(--ta-brand)] transition-colors hover:bg-[var(--ta-brand-wash)] cursor-pointer"
                          >
                            Details, checklist & comments
                          </button>
                        </article>
                      );
                    })}
                  </StaggerIn>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Calendar View */}
      {viewMode === "calendar" && filteredTasks.length > 0 && (
        <div className="ta-card p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCalendarCursor((c) => { const d = new Date(c.y, c.m - 1, 1); return { y: d.getFullYear(), m: d.getMonth() }; })}
              className="rounded-full border border-[var(--ta-border)] px-3 py-1.5 text-xs font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
            >
              ← Prev
            </button>
            <h3 className="text-base font-semibold text-[var(--ta-ink)]">{calendarData.label}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { const d = new Date(); setCalendarCursor({ y: d.getFullYear(), m: d.getMonth() }); }}
                className="rounded-full border border-[var(--ta-border)] px-3 py-1.5 text-xs font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCalendarCursor((c) => { const d = new Date(c.y, c.m + 1, 1); return { y: d.getFullYear(), m: d.getMonth() }; })}
                className="rounded-full border border-[var(--ta-border)] px-3 py-1.5 text-xs font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--ta-ink-muted)]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarData.cells.map((day, i) => {
              if (day === null) return <div key={`empty-${i}`} className="min-h-[76px] rounded-xl bg-[var(--ta-surface-subtle)]/50 sm:min-h-[96px]" />;
              const key = `${calendarCursor.y}-${String(calendarCursor.m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayTasks = calendarData.byDay.get(key) ?? [];
              const isToday = key === new Date().toISOString().slice(0, 10);
              return (
                <div key={key} className={`min-h-[76px] rounded-xl border p-1.5 sm:min-h-[96px] ${isToday ? "border-[var(--ta-brand-border)] bg-[var(--ta-brand-wash)]" : "border-[var(--ta-border-subtle)] bg-[var(--ta-surface)]"}`}>
                  <span className={`text-xs font-semibold tabular-nums ${isToday ? "text-[var(--ta-brand)]" : "text-[var(--ta-ink-secondary)]"}`}>{day}</span>
                  <div className="mt-1 space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={`${t.title} — ${STATUS_LABEL[t.status]} · ${t.priority}`}
                        onClick={() => setDetailTaskId(t.id)}
                        className="flex w-full items-center gap-1 truncate rounded-md bg-[var(--ta-surface-subtle)] px-1.5 py-0.5 text-left text-[11px] font-medium text-[var(--ta-ink)] hover:bg-[var(--ta-brand-wash)] cursor-pointer"
                      >
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: PRIORITY_DOT[t.priority] }} aria-hidden="true" />
                        <span className="truncate">{t.title}</span>
                      </button>
                    ))}
                    {dayTasks.length > 3 && <p className="px-1 text-[10px] text-[var(--ta-ink-muted)]">+{dayTasks.length - 3} more</p>}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-[var(--ta-ink-muted)]">Tasks are placed by their due date (IST). Tap a task to open its details.</p>
        </div>
      )}

      {/* Empty States */}
      {tasks.length === 0 && (
        <div className="ta-card px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[var(--ta-ink)]">
            No tasks in your queue yet.
          </p>
          <p className="text-xs text-[var(--ta-ink-muted)] mt-1">
            Create your first task to start tracking priorities, estimated effort, and due dates.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] transition-colors cursor-pointer"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Create First Task</span>
          </button>
        </div>
      )}

      {tasks.length > 0 && filteredTasks.length === 0 && hasActiveFilters && (
        <div className="ta-card px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[var(--ta-ink)]">
            No tasks match your current filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ta-brand)] hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      )}
      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          allTasks={tasks}
          meName={me.name}
          locked={getLockState(detailTask, me).locked}
          onClose={() => setDetailTaskId(null)}
        />
      )}
      {showAiDraft && (
        <AiTaskDraftModal
          assignable={(canAssignToOthers ? teammates.filter((t) => me.role !== "worker" || t.role === "worker") : teammates.filter((t) => t.id === me.id)).length ? (canAssignToOthers ? teammates.filter((t) => me.role !== "worker" || t.role === "worker") : teammates.filter((t) => t.id === me.id)) : [me]}
          meId={me.id}
          onClose={() => setShowAiDraft(false)}
          onApply={applyAiDraft}
        />
      )}
      <ExportReportModal
        open={showExportModal}
        tasks={filteredTasks}
        onClose={() => setShowExportModal(false)}
      />
    </section>
  );
}
