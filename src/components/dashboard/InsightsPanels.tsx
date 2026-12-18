import { AlertIcon, CalendarIcon, CheckIcon, SparklesIcon, UsersNavIcon } from "@/components/Icons";

export interface InsightsViewData {
  overdue: { id: string; title: string; assigneeName: string; due: string | null }[];
  dueSoon: { id: string; title: string; assigneeName: string; due: string | null }[];
  stale: { id: string; title: string; assigneeName: string }[];
  priorities: { id: string; title: string; priority: string; reasons: string[] }[];
  workload: { profileId: string; name: string; active: number; inProgress: number; overdue: number }[];
  overloadedNames: string[];
  trend: { date: string; count: number }[];
  completedInRange: number;
  canSeeTeam: boolean;
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="ta-card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ta-ink)]">
        {icon} {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function InsightsPanels({ data }: { data: InsightsViewData }) {
  const maxTrend = Math.max(1, ...data.trend.map((d) => d.count));
  const maxWorkload = Math.max(1, ...data.workload.map((w) => w.active));
  const alertCount = data.overdue.length + data.dueSoon.length + data.stale.length;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Smart Alerts" icon={<AlertIcon className="h-4 w-4 text-[var(--ta-warn)]" />}>
        {alertCount === 0 ? (
          <p className="text-sm text-[var(--ta-ink-muted)]">All clear — nothing overdue, due soon, or stale right now.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {data.overdue.slice(0, 4).map((t) => (
              <li key={t.id} className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--ta-blocked)]" aria-hidden="true" />
                <span><strong className="font-medium text-[var(--ta-ink)]">{t.title}</strong> <span className="text-[var(--ta-ink-muted)]">— overdue{t.due ? ` (due ${t.due})` : ""}, {t.assigneeName}</span></span>
              </li>
            ))}
            {data.dueSoon.slice(0, 3).map((t) => (
              <li key={t.id} className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--ta-warn)]" aria-hidden="true" />
                <span><strong className="font-medium text-[var(--ta-ink)]">{t.title}</strong> <span className="text-[var(--ta-ink-muted)]">— due {t.due}, {t.assigneeName}</span></span>
              </li>
            ))}
            {data.stale.slice(0, 3).map((t) => (
              <li key={t.id} className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--ta-ink-muted)]" aria-hidden="true" />
                <span><strong className="font-medium text-[var(--ta-ink)]">{t.title}</strong> <span className="text-[var(--ta-ink-muted)]">— in progress, no update for 7+ days ({t.assigneeName})</span></span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="What to do first" icon={<SparklesIcon className="h-4 w-4 text-[var(--ta-warn)]" />}>
        {data.priorities.length === 0 ? (
          <p className="text-sm text-[var(--ta-ink-muted)]">No active tasks waiting on you right now.</p>
        ) : (
          <ol className="space-y-2.5 text-sm">
            {data.priorities.map((p, i) => (
              <li key={p.id} className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--ta-dark-panel)] text-[11px] font-bold text-[var(--ta-mint-bright)]">{i + 1}</span>
                <span>
                  <strong className="font-medium capitalize text-[var(--ta-ink)]">{p.title}</strong>{" "}
                  <span className="text-[var(--ta-ink-muted)]">— {p.reasons.join("; ")}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--ta-ink-muted)]">
          <CalendarIcon className="h-3.5 w-3.5" /> Suggestions only — priorities are never changed automatically.
        </p>
      </Card>

      {data.canSeeTeam && (
        <Card title="Team Workload" icon={<UsersNavIcon className="h-4 w-4 text-[var(--ta-progress)]" />}>
          {data.workload.filter((w) => w.active > 0).length === 0 ? (
            <p className="text-sm text-[var(--ta-ink-muted)]">No active workload right now.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.workload.filter((w) => w.active > 0).slice(0, 6).map((w) => (
                <li key={w.profileId}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-[var(--ta-ink)]">{w.name}</span>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--ta-ink-muted)]">{w.active} active · {w.overdue} overdue</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--ta-surface-subtle)]">
                    <div
                      className={`bar-grow h-full rounded-full ${w.overdue > 0 ? "bg-[var(--ta-warn)]" : "bg-[var(--ta-accent)]"}`}
                      style={{ width: `${Math.max(4, Math.round((w.active / maxWorkload) * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {data.overloadedNames.length > 0 && (
            <p className="mt-3 rounded-xl bg-[var(--ta-warn-wash)] px-3 py-2 text-xs font-medium text-[var(--ta-warn)]">
              Heaviest load: {data.overloadedNames.join(", ")} — consider rebalancing.
            </p>
          )}
        </Card>
      )}

      <Card title={`Completions — last 14 days (${data.completedInRange} this week)`} icon={<CheckIcon className="h-4 w-4 text-[var(--ta-done)]" />}>
        <div className="flex h-28 items-end gap-1.5" role="img" aria-label={`Completions per day, latest day ${data.trend[data.trend.length - 1]?.count ?? 0}`}>
          {data.trend.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-[10px] tabular-nums text-[var(--ta-ink-muted)] opacity-0 transition group-hover:opacity-100">{d.count}</span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className="bar-grow w-full rounded-t-md bg-[var(--ta-accent)]"
                  style={{ height: `${Math.max(4, Math.round((d.count / maxTrend) * 100))}%`, transformOrigin: "bottom" }}
                  title={`${d.date}: ${d.count} completed`}
                />
              </div>
              <span className="mt-1.5 hidden text-[9px] text-[var(--ta-ink-muted)] sm:block">{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-[var(--ta-ink-muted)]">Counts only tasks with a recorded completion time.</p>
      </Card>
    </div>
  );
}
