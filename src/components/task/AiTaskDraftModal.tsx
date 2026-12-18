"use client";

import { useState } from "react";
import type { Priority, Profile } from "@/lib/types";
import { draftTaskFromText, type TaskDraft } from "@/app/actions/ai-insights";
import { CloseIcon } from "@/components/Icons";

export function AiTaskDraftModal({
  assignable,
  meId,
  onClose,
  onApply,
}: {
  assignable: Profile[];
  meId: string;
  onClose: () => void;
  onApply: (draft: TaskDraft & { checklistText: string }) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [checklistText, setChecklistText] = useState("");

  async function generate() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await draftTaskFromText(text.trim());
    setBusy(false);
    if ("error" in res && res.error) {
      setError(res.error);
      return;
    }
    if ("draft" in res && res.draft) setDraft(res.draft);
  }

  const inputCls = "ta-input text-sm";

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Draft a task with AI">
      <div className="absolute inset-0 bg-[#0a2e25]/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-[var(--ta-surface)] shadow-[var(--ta-shadow-lg)] sm:rounded-3xl">
        <header className="flex items-start justify-between gap-3 border-b border-[var(--ta-border)] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ta-ink)]">Describe the task in your own words</h2>
            <p className="mt-0.5 text-xs text-[var(--ta-ink-muted)]">
              AI drafts the title, priority, assignee suggestion, due date and estimate. You confirm before anything is created — normal assignment permissions still apply.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close AI task draft" className="shrink-0 rounded-full p-2 text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer">
            <CloseIcon />
          </button>
        </header>

        <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label htmlFor="ai-task-text" className="mb-1.5 block text-xs font-medium text-[var(--ta-ink-secondary)]">
              What needs to be done?
            </label>
            <textarea
              id="ai-task-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="e.g. Optimize the homepage speed before Friday. Assign it to the web developer with high priority, about 2 hours."
              className="ta-input h-auto resize-y py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => void generate()}
              disabled={busy || text.trim().length < 8}
              className="mt-2 rounded-full bg-[var(--ta-dark-panel)] px-4 py-2 text-xs font-semibold text-[var(--ta-mint-bright)] disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Drafting…" : "Draft with AI"}
            </button>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]">{error}</p>
          )}

          {draft && (
            <div className="space-y-3 rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface-subtle)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ta-ink-muted)]">
                Draft preview · {draft.source === "groq" ? "Groq AI" : "built-in parser"} · adjust anything before confirming
              </p>
              <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Title
                <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={200} className={`${inputCls} mt-1`} />
              </label>
              <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Description
                <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={2} className={`${inputCls} mt-1 h-auto resize-y py-2`} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Priority
                  <select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })} className={`${inputCls} mt-1`}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Assign to
                  <select value={draft.assigneeId} onChange={(e) => setDraft({ ...draft, assigneeId: e.target.value })} className={`${inputCls} mt-1`}>
                    {assignable.map((p) => (
                      <option key={p.id} value={p.id}>{p.id === meId ? `${p.name} (myself)` : p.name}{p.job_title ? ` — ${p.job_title}` : ""}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Due date
                  <input type="datetime-local" value={draft.dueDate ? draft.dueDate.slice(0, 16) : ""} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value || null })} className={`${inputCls} mt-1 font-mono`} />
                </label>
                <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Estimate (minutes)
                  <input type="number" min={0} step={15} value={draft.estimatedMinutes ?? ""} onChange={(e) => setDraft({ ...draft, estimatedMinutes: e.target.value ? Number(e.target.value) : null })} className={`${inputCls} mt-1 font-mono`} />
                </label>
              </div>
              <p className="text-xs text-[var(--ta-ink-muted)]">{draft.assigneeReason}</p>
              <label className="block text-xs font-medium text-[var(--ta-ink-secondary)]">Checklist (optional, one item per line)
                <textarea value={checklistText} onChange={(e) => setChecklistText(e.target.value)} rows={2} placeholder={"Audit current speed\nCompress hero images"} className={`${inputCls} mt-1 h-auto resize-y py-2`} />
              </label>
            </div>
          )}
        </div>

        <footer className="flex items-center gap-2 border-t border-[var(--ta-border)] px-5 py-4">
          <button
            type="button"
            disabled={!draft || !draft.title.trim()}
            onClick={() => draft && onApply({ ...draft, checklistText })}
            className="rounded-full bg-[var(--ta-brand)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            Use this draft
          </button>
          <button type="button" onClick={onClose} className="rounded-full border border-[var(--ta-border)] px-4 py-2 text-sm font-medium text-[var(--ta-ink-secondary)] cursor-pointer">
            Cancel
          </button>
          <span className="ml-auto hidden text-[11px] text-[var(--ta-ink-muted)] sm:block">Nothing is created until you confirm in the task form.</span>
        </footer>
      </div>
    </div>
  );
}
