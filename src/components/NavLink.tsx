"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import Spinner from "@/components/Spinner";

// Must render inside <Link> to see that link's pending state.
function PendingSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner className="h-3.5 w-3.5 shrink-0" /> : null;
}

// A nav link that shows a spinner the instant it's clicked, so a slow page
// never looks like a dead click.
export default function NavLink({
  href,
  className,
  current,
  children,
}: {
  href: string;
  className: string;
  current: boolean;
  children: ReactNode;
}) {
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={className}>
      {children}
      <PendingSpinner />
    </Link>
  );
}
