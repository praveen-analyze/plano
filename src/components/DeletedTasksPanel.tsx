"use client";
import { useState, useTransition } from "react";
import { getDeletedTaskActivity, type DeletionActivity } from "@/app/actions/deletions";
import { roleLabel } from "@/lib/labels";
import type { Role } from "@/lib/types";
import { CloseIcon } from "@/components/Icons";

export default function DeletedTasksPanel({
  initial,
  onClose,
}: {
  initial: DeletionActivity;
  onClose: () => void;
}) {
  const [total, setTotal] = useState(initial.total);
  const [extra, setExtra] = useState<DeletionActivity["items"]>([]);
  const [error, setError] = useState(initial.error ?? "");
  const [pending, startTransition] = useTransition();
  const items = [
    ...initial.items,
    ...extra.filter((item) => !initial.items.some((first) => first.id === item.id)),
  ];

  return (
    <section
      id="deleted-task-activity"
      aria-labelledby="deleted-task-heading"
      className="ta-card p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ta-border-subtle)]">
        <div>
          <h3 id="deleted-task-heading" className="text-sm font-semibold text-[var(--ta-ink)]">
            Deleted tasks
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ta-ink-muted)]">
            Who deleted each task and when. Activity is recorded from this update onward.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close deleted tasks"
          className="plano-ai-close text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
        >
          <CloseIcon />
        </button>
      </div>
      <ul className="mt-1 divide-y divide-[var(--ta-border-subtle)] max-h-80 overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="py-3 text-sm break-words">
            <p className="text-[var(--ta-ink)]">
              <strong>{item.actor}</strong> deleted <strong>{item.title}</strong>.
            </p>
            <p className="mt-1 text-xs text-[var(--ta-ink-muted)]">
              {roleLabel(item.actorRole as Role)} · Assigned to {item.assignee}
            </p>
            <time dateTime={item.deletedAt} className="text-xs text-[var(--ta-ink-muted)]">
              {new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Kolkata",
              }).format(new Date(item.deletedAt))}{" "}
              IST
            </time>
          </li>
        ))}
      </ul>
      {!items.length && !error && (
        <p className="py-4 text-sm text-[var(--ta-ink-muted)]">No deleted tasks to review yet.</p>
      )}
      {error && (
        <p role="alert" className="report-error">
          {error}
        </p>
      )}
      {(items.length < total || error) && (
        <button
          type="button"
          className="ui-button mt-3 border border-[var(--ta-border)] bg-[var(--ta-surface)]"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              try {
                const result = await getDeletedTaskActivity(error ? 0 : items.length);
                if (result.error) {
                  setError(result.error);
                  return;
                }
                setError("");
                setTotal(result.total);
                setExtra((prev) => [
                  ...prev,
                  ...result.items.filter(
                    (item) => !prev.some((existing) => existing.id === item.id)
                  ),
                ]);
              } catch {
                setError("Could not load deleted tasks. Please try again.");
              }
            })
          }
        >
          {pending ? "Loading..." : error ? "Try again" : "Load more"}
        </button>
      )}
    </section>
  );
}
