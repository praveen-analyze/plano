"use client";

import { useEffect, useState } from "react";
import type { Task, TaskActivity, TaskComment } from "@/lib/types";
import { formatEstimatedTime } from "@/lib/labels";
import { getTaskActivity, getTaskComments, addTaskComment, toggleSubtask, addSubtask } from "@/app/actions/task-extras";
import { CloseIcon, LockIcon, PlusIcon } from "@/components/Icons";

const ACTION_LABELS: Record<string, string> = {
  created: "Created task",
  status_changed: "Changed status",
  completion_details_saved: "Saved completion details",
  commented: "Commented",
  checklist_updated: "Updated checklist",
  bulk_updated: "Bulk update",
  deleted: "Deleted task",
  recurrence_spawned: "Next occurrence scheduled",
};

export function TaskDetailModal({
  task,
  allTasks,
  meName,
  locked,
  onClose,
}: {
  task: Task;
  allTasks: Task[];
  meName: string;
  locked: boolean;
  onClose: () => void;
}) {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [activity, setActivity] = useState<TaskActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checklist, setChecklist] = useState(task.checklist);
  const [newSubtask, setNewSubtask] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [c, a] = await Promise.all([getTaskComments(task.id), getTaskActivity(task.id)]);
      if (cancelled) return;
      if ("comments" in c && c.comments) setComments(c.comments);
      if ("activity" in a && a.activity) setActivity(a.activity);
      if ("error" in c && c.error && "error" in a && a.error) setError(c.error);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [task.id]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const byId = new Map(allTasks.map((t) => [t.id, t]));
  const doneCount = checklist.filter((c) => c.done).length;

  async function onToggleSubtask(id: string) {
    setError(null);
    setChecklist((prev) => prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));
    const res = await toggleSubtask(task.id, id);
    if ("error" in res && res.error) {
      setError(res.error);
      setChecklist(task.checklist);
    } else if ("checklist" in res && res.checklist) {
      setChecklist(res.checklist);
    }
  }

  async function onAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    setBusy(true);
    const res = await addSubtask(task.id, newSubtask.trim());
    setBusy(false);
    if ("error" in res && res.error) setError(res.error);
    else if ("checklist" in res && res.checklist) {
      setChecklist(res.checklist);
      setNewSubtask("");
    }
  }

  async function onAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setBusy(true);
    const body = commentBody.trim();
    const res = await addTaskComment(task.id, body);
    setBusy(false);
    if ("error" in res && res.error) {
      setError(res.error);
      return;
    }
    setComments((prev) => [
      ...prev,
      { id: ("id" in res && res.id) || String(Date.now()), task_id: task.id, author_id: "", author_name: meName, body, created_at: new Date().toISOString() },
    ]);
    setCommentBody("");
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Task details: ${task.title}`}>
      <div className="absolute inset-0 bg-[#0a2e25]/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="task-detail-panel relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[var(--ta-surface)] shadow-[var(--ta-shadow-lg)] sm:rounded-3xl">
        <header className="flex items-start justify-between gap-3 border-b border-[var(--ta-border)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--ta-brand-wash)] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[var(--ta-brand)]">{task.priority}</span>
              <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ta-ink-secondary)]">{task.status.replace("_", " ")}</span>
              {locked && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ta-ink-muted)]">
                  <LockIcon className="h-3 w-3" /> View only
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-semibold leading-snug text-[var(--ta-ink)]">{task.title}</h2>
            <p className="mt-1 text-xs text-[var(--ta-ink-muted)]">
              {task.assignee ? `Assigned to ${task.assignee.name}` : "Unassigned"}
              {task.is_self_assigned ? " · Self-assigned" : task.assigner ? ` · by ${task.assigner.name}` : ""}
              {task.due_date ? ` · Due ${task.due_date.slice(0, 10)}` : " · No due date"}
              {task.estimated_minutes ? ` · Est. ${formatEstimatedTime(task.estimated_minutes)}` : ""}
              {task.recurring ? ` · Repeats ${task.recurring}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close task details" className="shrink-0 rounded-full p-2 text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer">
            <CloseIcon />
          </button>
        </header>

        <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6">
          {error && (
            <p role="alert" className="rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]">{error}</p>
          )}

          {task.description && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Description</h3>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ta-ink-secondary)]">{task.description}</p>
            </section>
          )}

          {task.labels.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Labels</h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {task.labels.map((l) => (
                  <span key={l} className="rounded-full bg-[var(--ta-brand-wash)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ta-brand)]">{l}</span>
                ))}
              </div>
            </section>
          )}

          {task.dependencies.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Depends on</h3>
              <ul className="mt-1.5 space-y-1 text-sm text-[var(--ta-ink-secondary)]">
                {task.dependencies.map((depId) => {
                  const dep = byId.get(depId);
                  return (
                    <li key={depId} className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${dep?.status === "done" ? "bg-[var(--ta-done)]" : "bg-[var(--ta-warn)]"}`} />
                      {dep ? `${dep.title} — ${dep.status.replace("_", " ")}` : "Task outside your visible list"}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Checklist</h3>
              {checklist.length > 0 && <span className="text-xs tabular-nums text-[var(--ta-ink-muted)]">{doneCount}/{checklist.length} done</span>}
            </div>
            {checklist.length > 0 && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--ta-surface-subtle)]" aria-hidden="true">
                <div className="bar-grow h-full rounded-full bg-[var(--ta-accent)]" style={{ width: `${Math.round((doneCount / checklist.length) * 100)}%` }} />
              </div>
            )}
            {checklist.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ta-ink-muted)]">No checklist items yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {checklist.map((c) => (
                  <li key={c.id}>
                    <label className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--ta-surface-subtle)] ${locked ? "cursor-not-allowed opacity-60" : ""}`}>
                      <input type="checkbox" checked={c.done} disabled={locked} onChange={() => void onToggleSubtask(c.id)} className="h-4 w-4 accent-[#1fa97a]" />
                      <span className={c.done ? "text-[var(--ta-ink-muted)] line-through" : "text-[var(--ta-ink-secondary)]"}>{c.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {!locked && (
              <form onSubmit={onAddSubtask} className="mt-2 flex gap-2">
                <input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} placeholder="Add checklist item…" maxLength={200} className="ta-input h-9 flex-1 text-sm" aria-label="New checklist item" />
                <button type="submit" disabled={busy || !newSubtask.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--ta-dark-panel)] px-3.5 text-xs font-semibold text-[var(--ta-mint-bright)] disabled:opacity-50 cursor-pointer">
                  <PlusIcon className="h-3.5 w-3.5" /> Add
                </button>
              </form>
            )}
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Comments</h3>
            {loading ? (
              <p className="mt-2 text-sm text-[var(--ta-ink-muted)]">Loading…</p>
            ) : comments.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ta-ink-muted)]">No comments yet. Start the discussion below.</p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {comments.map((c) => (
                  <li key={c.id} className="rounded-xl bg-[var(--ta-surface-subtle)] px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-[var(--ta-ink)]">{c.author_name} <span className="font-normal text-[var(--ta-ink-muted)]">· {new Date(c.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span></p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ta-ink-secondary)]">{c.body}</p>
                  </li>
                ))}
              </ul>
            )}
            {!locked ? (
              <form onSubmit={onAddComment} className="mt-3 space-y-2">
                <textarea value={commentBody} onChange={(e) => setCommentBody(e.target.value)} rows={2} maxLength={1000} placeholder="Add a comment…" className="ta-input h-auto resize-y py-2.5 text-sm" aria-label="Add a comment" />
                <button type="submit" disabled={busy || !commentBody.trim()} className="rounded-full bg-[var(--ta-brand)] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer">
                  Post Comment
                </button>
              </form>
            ) : (
              <p className="mt-2 text-xs text-[var(--ta-ink-muted)]">This task is view-only for you, so commenting is disabled.</p>
            )}
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">Activity</h3>
            {loading ? (
              <p className="mt-2 text-sm text-[var(--ta-ink-muted)]">Loading…</p>
            ) : activity.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ta-ink-muted)]">No recorded activity yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-baseline gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 translate-y-[-2px] rounded-full bg-[var(--ta-accent)]" aria-hidden="true" />
                    <span className="text-[var(--ta-ink-secondary)]">
                      <strong className="font-medium text-[var(--ta-ink)]">{a.actor_name}</strong> — {ACTION_LABELS[a.action] ?? a.action}
                      {a.details ? <span className="text-[var(--ta-ink-muted)]"> · {a.details}</span> : null}
                      <span className="block text-[11px] text-[var(--ta-ink-muted)]">{new Date(a.created_at).toLocaleString("en-IN")}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
