import type { TaskStatus } from "@/lib/types";

export function StatusGlyph({
  status,
  className = "h-4 w-4",
}: {
  status: TaskStatus;
  className?: string;
}) {
  if (status === "todo") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className={`${className} text-[var(--ta-todo)]`}
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.75" />
      </svg>
    );
  }

  if (status === "in_progress") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className={`${className} text-[var(--ta-progress)]`}
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8H8V2.5Z" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={`${className} text-[var(--ta-done)]`}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6" fill="currentColor" />
      <path
        d="m5.2 8.2 1.9 1.9 3.7-4"
        stroke="#ffffff"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
