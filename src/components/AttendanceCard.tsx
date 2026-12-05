"use client";

import { useMemo, useState, useTransition } from "react";
import { checkIn, checkOut } from "@/app/actions/attendance";
import type { AttendanceRecord, Profile } from "@/lib/types";

function formatClock(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function Ring({ radius, percent, color }: { radius: number; percent: number; color: string }) {
  const circumference = 2 * Math.PI * radius;
  return (
    <>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--ta-surface-subtle)" strokeWidth="8" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${(circumference * percent) / 100} ${circumference}`}
        transform="rotate(-90 60 60)"
      />
    </>
  );
}

export default function AttendanceCard({
  me,
  teammates,
  todayRecords,
  teamView,
}: {
  me: Profile;
  teammates: Profile[];
  // Everyone's check-ins today for a lead's team view; just the viewer's own otherwise.
  todayRecords: AttendanceRecord[];
  teamView: boolean;
}) {
  const [mine, setMine] = useState<AttendanceRecord | null>(
    todayRecords.find((r) => r.user_id === me.id) ?? null
  );
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function act(action: typeof checkIn) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
        return;
      }
      setMine({
        user_id: me.id,
        date: "",
        check_in: result.check_in ?? new Date().toISOString(),
        check_out: result.check_out ?? null,
      });
    });
  }

  const presence = useMemo(() => {
    const presentIds = new Set(todayRecords.map((r) => r.user_id));
    if (mine) presentIds.add(me.id);
    else presentIds.delete(me.id);
    const rate = (role: Profile["role"]) => {
      const group = teammates.filter((p) => p.role === role);
      if (group.length === 0) return { present: 0, total: 0, percent: 0 };
      const present = group.filter((p) => presentIds.has(p.id)).length;
      return { present, total: group.length, percent: Math.round((present / group.length) * 100) };
    };
    return { employees: rate("worker"), leads: rate("tl") };
  }, [todayRecords, teammates, mine, me.id]);

  return (
    <section aria-labelledby="attendance-heading" className="ta-card p-5 min-w-0">
      <h2 id="attendance-heading" className="text-base font-semibold text-[var(--ta-ink)]">
        Attendance
      </h2>

      <div className="mt-4 rounded-xl bg-[var(--ta-surface-subtle)] p-3.5">
        <p className="text-xs text-[var(--ta-ink-muted)]">Today</p>
        <p className="mt-0.5 text-sm font-semibold text-[var(--ta-ink)]">
          {!mine
            ? "Not checked in"
            : mine.check_out
              ? `Checked out at ${formatClock(mine.check_out)}`
              : `Checked in at ${formatClock(mine.check_in)}`}
        </p>
        {mine?.check_out && (
          <p className="mt-0.5 text-[11px] text-[var(--ta-ink-muted)]">
            In at {formatClock(mine.check_in)} · see you tomorrow
          </p>
        )}
        {!mine?.check_out && (
          <button
            type="button"
            disabled={pending}
            onClick={() => act(mine ? checkOut : checkIn)}
            className={`mt-3 h-10 w-full rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              mine
                ? "border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink)] hover:bg-[var(--ta-canvas)]"
                : "bg-[var(--ta-brand)] text-white hover:bg-[var(--ta-brand-hover)]"
            }`}
          >
            {pending ? "Saving..." : mine ? "Check out" : "Check in"}
          </button>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs text-[var(--ta-blocked)]">
            {error}
          </p>
        )}
      </div>

      {teamView && (
        <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label="Present today">
              <Ring radius={52} percent={presence.employees.percent} color="var(--ta-brand)" />
              <Ring radius={38} percent={presence.leads.percent} color="var(--ta-warn)" />
            </svg>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-center sm:text-left">
            <div>
              <dt className="text-[11px] text-[var(--ta-ink-muted)]">Employees</dt>
              <dd className="text-lg font-semibold tabular-nums text-[var(--ta-brand)]">
                {presence.employees.percent}%
              </dd>
              <dd className="text-[11px] tabular-nums text-[var(--ta-ink-muted)]">
                {presence.employees.present}/{presence.employees.total} in
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--ta-ink-muted)]">Team leads</dt>
              <dd className="text-lg font-semibold tabular-nums text-[var(--ta-warn)]">
                {presence.leads.percent}%
              </dd>
              <dd className="text-[11px] tabular-nums text-[var(--ta-ink-muted)]">
                {presence.leads.present}/{presence.leads.total} in
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
