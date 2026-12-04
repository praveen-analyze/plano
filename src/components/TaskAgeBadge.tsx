"use client";
import { useEffect, useState } from "react";
import type { Task } from "@/lib/types";

export default function TaskAgeBadge({ task }: { task: Task }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);
  if (task.status !== "in_progress" || now === null) return null;
  const old = now - Date.parse(task.created_at) > 7 * 86400000;
  return <span title="Age since task creation; Old means more than 7 days"
    className={"rounded-full px-2 py-1 text-xs font-semibold " + (old ? "bg-[var(--ta-warn-wash)] text-[var(--ta-warn)]" : "bg-[var(--ta-done-wash)] text-[var(--ta-done)]")}>
    {old ? "Old" : "New"}
  </span>;
}
