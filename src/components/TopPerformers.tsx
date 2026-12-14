"use client";

import { useEffect, useMemo, useState } from "react";
import type { Profile, Task } from "@/lib/types";
import { istPeriodStart, type RankingPeriod } from "@/lib/attendance";
import { dueAt } from "@/lib/report-context";
import { roleLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";

const PERIODS: { id: RankingPeriod; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];
const MAX_ROWS = 5;

export default function TopPerformers({ tasks, teammates }: { tasks: Task[]; teammates: Profile[] }) {
  const [period, setPeriod] = useState<RankingPeriod>("month");
  const [now, setNow] = useState<number | null>(null);

  // Read the clock after mount (not during render) and keep period edges fresh
  // if the tab stays open across midnight.
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 5 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const ranking = useMemo(() => {
    if (now === null) return [];
    const start = istPeriodStart(period, now);
    const stats = new Map<string, { done: number; onTime: number }>();
    for (const task of tasks) {
      if (task.status !== "done" || !task.assigned_to || !task.completed_at) continue;
      const completedMs = Date.parse(task.completed_at);
      if (!Number.isFinite(completedMs) || completedMs < start) continue;
      const entry = stats.get(task.assigned_to) ?? { done: 0, onTime: 0 };
      entry.done += 1;
      // No deadline (or an unreadable one) never counts against someone.
      const due = task.due_date ? dueAt(task.due_date) : NaN;
      if (!Number.isFinite(due) || completedMs <= due) entry.onTime += 1;
      stats.set(task.assigned_to, entry);
    }
    return teammates
      .filter((p) => p.role === "worker" || p.role === "tl")
      .map((p) => ({ profile: p, ...(stats.get(p.id) ?? { done: 0, onTime: 0 }) }))
      .filter((row) => row.done > 0)
      .sort((a, b) => b.done - a.done || b.onTime - a.onTime || a.profile.name.localeCompare(b.profile.name))
      .slice(0, MAX_ROWS);
  }, [tasks, teammates, period, now]);

  const leaderDone = ranking[0]?.done ?? 0;

  return (
    <section aria-labelledby="top-performer-heading" className="ta-card p-5 min-w-0">
      <h2 id="top-performer-heading" className="text-base font-semibold text-[var(--ta-ink)]">
        Top Performer
      </h2>

      <div role="tablist" aria-label="Ranking period" className="mt-3 flex gap-5 border-b border-[var(--ta-border-subtle)]">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={period === p.id}
            onClick={() => setPeriod(p.id)}
            className={`-mb-px border-b-2 pb-2 text-xs font-medium transition-colors cursor-pointer ${
              period === p.id
                ? "border-[var(--ta-brand)] text-[var(--ta-brand)]"
                : "border-transparent text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {ranking.length === 0 ? (
        <p className="py-8 text-center text-xs text-[var(--ta-ink-muted)]">
          {now === null ? "Loading..." : "No completed tasks in this period yet."}
        </p>
      ) : (
        <ol className="mt-1 divide-y divide-[var(--ta-border-subtle)]">
          {ranking.map((row, index) => (
            <li key={row.profile.id} className="flex items-center gap-3 py-3">
              <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-[var(--ta-ink-muted)]">
                {index + 1}
              </span>
              <Avatar name={row.profile.name} src={row.profile.avatar_url} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-[var(--ta-ink)]">{row.profile.name}</div>
                <div className="truncate text-[11px] text-[var(--ta-ink-muted)]">
                  {row.profile.job_title || roleLabel(row.profile.role)} · ID {row.profile.employee_id}
                </div>
              </div>
              <div className="w-24 sm:w-32 shrink-0">
                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="font-semibold tabular-nums text-[var(--ta-ink)]">{row.done} done</span>
                  <span className="tabular-nums text-[var(--ta-ink-muted)]">
                    {Math.round((row.onTime / row.done) * 100)}% on time
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--ta-surface-subtle)]">
                  <div
                    className="bar-grow h-full rounded-full bg-[var(--ta-accent)]"
                    style={{ width: `${Math.max(6, Math.round((row.done / leaderDone) * 100))}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
