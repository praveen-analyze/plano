"use client";

import dynamic from "next/dynamic";

// Charts (recharts is ~560KB) and the floating AI chat aren't needed for the
// first paint, so load them after the task board is already usable.
export const LazyAnalyticsPanel = dynamic(() => import("@/components/AnalyticsPanel"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-72 rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] animate-pulse"
    />
  ),
});

export const LazyReportChat = dynamic(() => import("@/components/ReportChat"), { ssr: false });
