"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAssignmentsRead } from "@/app/actions/notifications";

export type AssignmentNotice = { id: string; text: string; created: string; unread: boolean };
export default function AssignmentNotifications({ items, unread, through }: { items: AssignmentNotice[]; unread: number; through: string }) {
  const router = useRouter();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) menuRef.current.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuRef.current?.open) {
        menuRef.current.open = false;
        menuRef.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, []);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 60000);
    return () => clearInterval(timer);
  }, [router]);
  return <details ref={menuRef} className="notification-menu relative" onToggle={event => {
    const menu = event.currentTarget;
    if (menu.open) menu.style.setProperty("--notification-top", (menu.getBoundingClientRect().bottom + 8) + "px");
  }}>
    <summary aria-label={"Task notifications, " + unread + " unread"} className="notification-trigger relative inline-flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:text-[var(--ta-ink)] transition-colors">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-[1.1rem] h-[1.1rem] items-center justify-center rounded-full border-2 border-[var(--ta-surface)] bg-[var(--ta-warn)] px-1 text-[10px] font-bold tabular-nums text-white leading-none">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </summary>
    <div className="notification-panel absolute right-0 top-full z-30 mt-2.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-4">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--ta-border-subtle)]"><strong className="text-sm font-semibold text-[var(--ta-ink)]">Task assignments</strong>
        <button type="button" disabled={pending || unread === 0} className="text-xs font-medium text-[var(--ta-brand)] hover:underline disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed" onClick={() => startTransition(async () => {
          try { const result = await markAssignmentsRead(through); setError(result.error ?? ""); }
          catch { setError("Could not mark notifications as read."); }
        })}>Mark all read</button>
      </div>
      <ul className="mt-1 max-h-80 overflow-y-auto divide-y divide-[var(--ta-border-subtle)]">
        {items.map(item => <li key={item.id} className={"py-3 text-xs leading-relaxed " + (item.unread ? "font-medium text-[var(--ta-ink)]" : "text-[var(--ta-ink-muted)]")}>
          <div className="flex items-start gap-2">
            {item.unread && <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ta-brand)]" />}
            <div className="min-w-0">
              <p>{item.text}</p>
              <time dateTime={item.created} className="mt-1 block text-[11px] font-normal text-[var(--ta-ink-muted)]">{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created))}</time>
            </div>
          </div>
        </li>)}
      </ul>
      {!items.length && <p className="py-5 text-center text-xs text-[var(--ta-ink-muted)]">No task assignments yet.</p>}
      {items.length === 50 && <p className="pt-2 border-t border-[var(--ta-border-subtle)] text-[11px] text-[var(--ta-ink-muted)]">Showing the latest 50 assignments.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-[var(--ta-blocked)]">{error}</p>}
    </div>
  </details>;
}
