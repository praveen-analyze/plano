"use client";

import { useFormStatus } from "react-dom";
import { LogoutIcon } from "@/components/Icons";
import Spinner from "@/components/Spinner";

export default function SignOutButton({
  compact = false,
  rail = false,
}: {
  compact?: boolean;
  rail?: boolean;
}) {
  const { pending } = useFormStatus();

  if (rail) {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label="Sign out"
        title="Sign out"
        className="rail-link cursor-pointer disabled:opacity-60 disabled:cursor-wait"
      >
        {pending ? <Spinner className="h-4 w-4" /> : <LogoutIcon className="h-[18px] w-[18px]" />}
        <span className="sr-only">{pending ? "Signing out..." : "Sign out"}</span>
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Sign out"
      className={`inline-flex items-center justify-center gap-2 rounded-full border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] font-semibold text-[var(--ta-blocked)] transition-all hover:-translate-y-px hover:border-[var(--ta-blocked)] disabled:opacity-70 disabled:cursor-wait cursor-pointer ${
        compact ? "min-h-10 gap-1 whitespace-nowrap px-3 py-1.5 text-xs" : "w-full px-3 py-2 text-xs"
      }`}
    >
      {pending ? <Spinner className="h-3.5 w-3.5" /> : <LogoutIcon className="h-3.5 w-3.5" />}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
