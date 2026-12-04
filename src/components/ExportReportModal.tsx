"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { format, startOfMonth, subDays } from "date-fns";
import gsap from "gsap";
import type { Task } from "@/lib/types";
import {
  type ExportFormat,
  type TimelineBasis,
  filterTasksByTimeline,
  triggerReportDownload,
} from "@/lib/exportReport";
import SelectMenu, { type SelectOption } from "@/components/SelectMenu";
import { AlertIcon, CloseIcon, DownloadIcon } from "@/components/Icons";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

const TIMELINE_OPTIONS: SelectOption[] = [
  { value: "created_at", label: "Created date", hint: "When tasks were added" },
  { value: "due_date", label: "Due date", hint: "Target deadline date" },
  { value: "completed_at", label: "Completed date", hint: "When tasks finished" },
];

function ExportModalBody({
  tasks,
  initialDateFrom,
  initialDateTo,
  onClose,
}: {
  tasks: Task[];
  initialDateFrom: string;
  initialDateTo: string;
  onClose: () => void;
}) {
  const [basis, setBasis] = useState<TimelineBasis>("created_at");
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [reportFormat, setReportFormat] = useState<ExportFormat>("xlsx");
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power1.out" });
    gsap.fromTo(cardRef.current, { opacity: 0, y: 8, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "power3.out" });
  }, []);

  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const matchingTasks = useMemo(() => {
    if (invalidRange) return [];
    return filterTasksByTimeline(tasks, basis, dateFrom, dateTo);
  }, [tasks, basis, dateFrom, dateTo, invalidRange]);

  function applyPreset(preset: "7d" | "30d" | "month" | "all") {
    const today = new Date();
    const todayStr = format(today, "yyyy-MM-dd");
    if (preset === "7d") {
      setDateFrom(format(subDays(today, 6), "yyyy-MM-dd"));
      setDateTo(todayStr);
    } else if (preset === "30d") {
      setDateFrom(format(subDays(today, 29), "yyyy-MM-dd"));
      setDateTo(todayStr);
    } else if (preset === "month") {
      setDateFrom(format(startOfMonth(today), "yyyy-MM-dd"));
      setDateTo(todayStr);
    } else {
      setDateFrom("");
      setDateTo("");
    }
  }

  function handleExport() {
    if (invalidRange || matchingTasks.length === 0) return;
    triggerReportDownload(matchingTasks, reportFormat, dateFrom, dateTo);
    onClose();
  }

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101828]/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={cardRef} className="ta-card w-full max-w-lg p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[var(--ta-border-subtle)]">
          <div>
            <h3 id="export-modal-title" className="text-base sm:text-lg font-semibold text-[var(--ta-ink)]">
              Export Task Report
            </h3>
            <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
              Choose the timeline range and file format before downloading.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="export-timeline-basis"
              className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
            >
              Timeline based on
            </label>
            <SelectMenu
              id="export-timeline-basis"
              value={basis}
              onChange={(v) => setBasis(v as TimelineBasis)}
              options={TIMELINE_OPTIONS}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-[var(--ta-ink-secondary)]">
                Timeline range
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "7d", label: "Last 7 days" },
                  { id: "30d", label: "Last 30 days" },
                  { id: "month", label: "This month" },
                  { id: "all", label: "All dates" },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id as "7d" | "30d" | "month" | "all")}
                    className="rounded-md bg-[var(--ta-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-brand-wash)] hover:text-[var(--ta-brand)] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="export-date-from"
                  className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
                >
                  From date
                </label>
                <input
                  id="export-date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="ta-input font-mono text-base sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="export-date-to"
                  className="block text-[11px] font-medium text-[var(--ta-ink-muted)] mb-1"
                >
                  To date
                </label>
                <input
                  id="export-date-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="ta-input font-mono text-base sm:text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--ta-ink-secondary)]">
              Export format
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReportFormat("xlsx")}
                aria-pressed={reportFormat === "xlsx"}
                className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  reportFormat === "xlsx"
                    ? "border-[var(--ta-brand)] bg-[var(--ta-brand-wash)]/55 ring-2 ring-[var(--ta-brand)]/15"
                    : "border-[var(--ta-border)] bg-[var(--ta-surface)] hover:border-[var(--ta-border-strong)]"
                }`}
              >
                <div className="text-sm font-semibold text-[var(--ta-ink)]">Excel (.xlsx)</div>
                <div className="text-[11px] text-[var(--ta-ink-muted)] mt-0.5">
                  Formatted workbook with column widths
                </div>
              </button>

              <button
                type="button"
                onClick={() => setReportFormat("csv")}
                aria-pressed={reportFormat === "csv"}
                className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  reportFormat === "csv"
                    ? "border-[var(--ta-brand)] bg-[var(--ta-brand-wash)]/55 ring-2 ring-[var(--ta-brand)]/15"
                    : "border-[var(--ta-border)] bg-[var(--ta-surface)] hover:border-[var(--ta-border-strong)]"
                }`}
              >
                <div className="text-sm font-semibold text-[var(--ta-ink)]">CSV (.csv)</div>
                <div className="text-[11px] text-[var(--ta-ink-muted)] mt-0.5">
                  Lightweight UTF-8 comma-separated file
                </div>
              </button>
            </div>
          </div>

          {invalidRange ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
            >
              <AlertIcon className="h-4 w-4 shrink-0" />
              <span>From date must be on or before To date.</span>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-[var(--ta-canvas)] border border-[var(--ta-border)] px-3.5 py-2.5 text-xs">
              <span className="text-[var(--ta-ink-secondary)]">Tasks included in export</span>
              <span className="font-semibold tabular-nums text-[var(--ta-ink)]">
                {matchingTasks.length} {matchingTasks.length === 1 ? "task" : "tasks"}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--ta-border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={invalidRange || matchingTasks.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[var(--ta-brand-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>Download {reportFormat === "xlsx" ? "Excel" : "CSV"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ExportReportModal({
  open,
  tasks,
  initialDateFrom = "",
  initialDateTo = "",
  onClose,
}: {
  open: boolean;
  tasks: Task[];
  initialDateFrom?: string;
  initialDateTo?: string;
  onClose: () => void;
}) {
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <ExportModalBody
      tasks={tasks}
      initialDateFrom={initialDateFrom}
      initialDateTo={initialDateTo}
      onClose={onClose}
    />,
    document.body
  );
}

