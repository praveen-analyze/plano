"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { getAssignmentNotifications, markAssignmentsRead } from "@/app/actions/notifications";

export type AssignmentNotice = { id: string; text: string; created: string; unread: boolean };

export default function AssignmentNotifications({
  items: initialItems,
  unread: initialUnread,
  through: initialThrough,
}: {
  items: AssignmentNotice[];
  unread: number;
  through: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [through, setThrough] = useState(initialThrough);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  // On narrow screens the panel switches to fixed positioning (see globals.css)
  // anchored just below the trigger, instead of overflowing the viewport.
  useEffect(() => {
    if (open && containerRef.current && triggerRef.current) {
      containerRef.current.style.setProperty(
        "--notification-top",
        triggerRef.current.getBoundingClientRect().bottom + 8 + "px"
      );
    }
  }, [open]);

  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  // Refresh only the bell's own payload — never the whole page.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void getAssignmentNotifications().then((res) => {
        if ("success" in res && res.success) {
          setItems(res.items);
          setUnread(res.unread);
          setThrough(res.through);
        }
      });
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div ref={containerRef} className="notification-menu relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={"Task notifications, " + unread + " unread"}
        className={`notification-trigger relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--ta-border)] bg-[var(--ta-card-bg,var(--ta-surface))] text-[var(--ta-ink-secondary)] shadow-[var(--ta-shadow-xs)] backdrop-blur-md transition-all hover:-translate-y-px hover:text-[var(--ta-ink)] ${
          open ? "bg-[var(--ta-surface-subtle)]" : ""
        }`}
      >
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-[1.1rem] h-[1.1rem] items-center justify-center rounded-full border-2 border-[var(--ta-surface)] bg-[var(--ta-warn)] px-1 text-[10px] font-bold tabular-nums text-white leading-none">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="notification-panel absolute right-0 top-full z-30 mt-2.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--ta-border-subtle)]">
            <strong className="text-sm font-semibold text-[var(--ta-ink)]">Task assignments</strong>
            <button
              type="button"
              disabled={pending || unread === 0}
              className="text-xs font-medium text-[var(--ta-brand)] hover:underline disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              onClick={() =>
                startTransition(async () => {
                  try {
                    const result = await markAssignmentsRead(through);
                    setError(result.error ?? "");
                    if (result.success) {
                      setUnread(0);
                      setItems((prev) => prev.map((i) => ({ ...i, unread: false })));
                    }
                  } catch {
                    setError("Could not mark notifications as read.");
                  }
                })
              }
            >
              Mark all read
            </button>
          </div>
          <ul className="mt-1 max-h-80 overflow-y-auto divide-y divide-[var(--ta-border-subtle)]">
            {items.map((item) => (
              <li
                key={item.id}
                className={"py-3 text-xs leading-relaxed " + (item.unread ? "font-medium text-[var(--ta-ink)]" : "text-[var(--ta-ink-muted)]")}
              >
                <div className="flex items-start gap-2">
                  {item.unread && (
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ta-brand)]" />
                  )}
                  <div className="min-w-0">
                    <p>{item.text}</p>
                    <time
                      dateTime={item.created}
                      className="mt-1 block text-[11px] font-normal text-[var(--ta-ink-muted)]"
                    >
                      {new Intl.DateTimeFormat("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(item.created))}
                    </time>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {!items.length && (
            <p className="py-5 text-center text-xs text-[var(--ta-ink-muted)]">No task assignments yet.</p>
          )}
          {items.length === 50 && (
            <p className="pt-2 border-t border-[var(--ta-border-subtle)] text-[11px] text-[var(--ta-ink-muted)]">
              Showing the latest 50 assignments.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-2 text-xs text-[var(--ta-blocked)]">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
