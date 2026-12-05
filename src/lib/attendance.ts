// Attendance days and ranking periods follow India time, like deadlines do.

const IST_OFFSET_MS = 19800000;

export function istDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export type RankingPeriod = "week" | "month" | "year";

// Epoch ms of the IST midnight that starts the current week (Mon), month, or year.
export function istPeriodStart(period: RankingPeriod, nowMs: number): number {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  if (period === "year") return Date.UTC(y, 0, 1) - IST_OFFSET_MS;
  if (period === "month") return Date.UTC(y, m, 1) - IST_OFFSET_MS;
  const sinceMonday = (ist.getUTCDay() + 6) % 7;
  return Date.UTC(y, m, d - sinceMonday) - IST_OFFSET_MS;
}
