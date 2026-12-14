/* eslint-disable @next/next/no-img-element */
const AVATAR_TONES = [
  "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]",
  "bg-[var(--ta-peach-wash)] text-[var(--ta-warn)]",
  "bg-[var(--ta-progress-wash)] text-[var(--ta-progress)]",
  "bg-[var(--ta-warn-wash)] text-[var(--ta-warn)]",
  "bg-[var(--ta-done-wash)] text-[var(--ta-done)]",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum = (sum + name.charCodeAt(i) * (i + 1)) % AVATAR_TONES.length;
  }
  return sum;
}

export default function Avatar({
  name,
  src,
  size = "sm",
}: {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  const tone = AVATAR_TONES[getToneIndex(name)];
  const sizeClass =
    size === "xs"
      ? "h-5 w-5 text-[11px]"
      : size === "md"
        ? "h-9 w-9 text-xs"
        : size === "lg"
          ? "h-12 w-12 text-sm"
          : size === "xl"
            ? "h-20 w-20 text-2xl"
            : "h-7 w-7 text-[11px]";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`shrink-0 rounded-full object-cover border border-[var(--ta-border)] bg-[var(--ta-surface-subtle)] ${sizeClass}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight ${sizeClass} ${tone}`}
    >
      {getInitials(name)}
    </span>
  );
}
