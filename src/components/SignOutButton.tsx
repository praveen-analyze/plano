"use client";

import { useFormStatus } from "react-dom";
import { LogoutIcon } from "@/components/Icons";
import Spinner from "@/components/Spinner";

export default function SignOutButton({ compact = false }: { compact?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Sign out"
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] font-semibold text-[var(--ta-blocked)] transition-colors hover:border-[var(--ta-blocked)] disabled:opacity-70 disabled:cursor-wait cursor-pointer ${
        compact ? "min-h-10 gap-1 whitespace-nowrap px-2.5 py-1.5 text-xs" : "w-full px-3 py-2 text-xs"
      }`}
    >
      {pending ? <Spinner className="h-3.5 w-3.5" /> : <LogoutIcon className="h-3.5 w-3.5" />}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
