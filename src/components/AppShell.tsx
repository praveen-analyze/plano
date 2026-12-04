import type { ReactNode } from "react";
import Link from "next/link";
import type { Profile } from "@/lib/types";
import { logout } from "@/app/actions/auth";
import { roleLabel, teamLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import ChatNavBadge from "@/components/ChatNavBadge";
import NotificationMenu from "@/components/NotificationMenu";
import ThemeToggle from "@/components/ThemeToggle";
import RevealText from "@/components/motion/RevealText";
import {
  ChatNavIcon,
  LogoutIcon,
  PlanoLogo,
  PlanoMark,
  ProfileUserIcon,
  TasksNavIcon,
  UsersNavIcon,
} from "@/components/Icons";

export default function AppShell({
  me,
  title,
  subtitle,
  active,
  children,
}: {
  me: Profile;
  title: string;
  subtitle?: string;
  active: "dashboard" | "chat" | "admin" | "profile";
  children: ReactNode;
}) {
  const showDashboardLink = me.role !== "admin";
  const showChatLink = me.role !== "admin";
  const showAdminLink = me.is_admin;

  return (
    <div className="workspace-shell min-h-screen flex flex-col lg:flex-row bg-[var(--ta-canvas)]">
      <a href="#main-content" className="skip-link">Skip to content</a>
      {/* Desktop TailAdmin White/Dark Sidebar */}
      <aside className="workspace-sidebar hidden lg:flex lg:w-[232px] lg:shrink-0 lg:flex-col lg:justify-between bg-[var(--ta-surface)] border-r border-[var(--ta-border)]">
        <div className="p-5 space-y-6">
          <div className="px-1 py-0.5">
            <PlanoLogo size="md" />
          </div>

          <div className="space-y-2">
            <div className="px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--ta-ink-muted)]">
              Menu
            </div>
            <nav aria-label="Workspace navigation" className="space-y-1">
              {showDashboardLink && (
                <Link
                  href="/dashboard"
                  aria-current={active === "dashboard" ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active === "dashboard"
                      ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                      : "text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <TasksNavIcon className="h-[18px] w-[18px] shrink-0" />
                  <span>Dashboard</span>
                </Link>
              )}

              {showChatLink && (
                <Link
                  href="/chat"
                  aria-current={active === "chat" ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active === "chat"
                      ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                      : "text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <ChatNavIcon className="h-[18px] w-[18px] shrink-0" />
                  <span>Team Chat</span>
                  <span className="ml-auto"><ChatNavBadge me={me} /></span>
                </Link>
              )}

              {showAdminLink && (
                <Link
                  href="/admin"
                  aria-current={active === "admin" ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active === "admin"
                      ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                      : "text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] hover:text-[var(--ta-ink)]"
                  }`}
                >
                  <UsersNavIcon className="h-[18px] w-[18px] shrink-0" />
                  <span>Team Admin</span>
                </Link>
              )}

              <Link
                href="/profile"
                aria-current={active === "profile" ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active === "profile"
                    ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                    : "text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] hover:text-[var(--ta-ink)]"
                }`}
              >
                <ProfileUserIcon className="h-[18px] w-[18px] shrink-0" />
                <span>User Profile</span>
              </Link>
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--ta-border)] space-y-3">
          <Link
            href="/profile"
            className="rounded-xl border border-[var(--ta-border)] bg-[var(--ta-canvas)] p-3 flex items-center gap-2.5 min-w-0 hover:border-[var(--ta-border-strong)] transition-colors"
          >
            <Avatar name={me.name} src={me.avatar_url} size="md" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--ta-ink)] truncate">{me.name}</div>
              <div className="text-xs text-[var(--ta-ink-muted)] truncate">
                {me.job_title ? `${me.job_title} · ` : ""}
                {roleLabel(me.role)}
              </div>
              <div className="text-[11px] font-mono text-[var(--ta-ink-muted)] truncate">
                {me.employee_id}
              </div>
            </div>
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-3 py-2 text-xs font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
            >
              <LogoutIcon className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky TailAdmin Top Bar */}
        <header className="workspace-header sticky top-0 z-20 bg-[var(--ta-surface)] border-b border-[var(--ta-border)] px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PlanoMark className="h-7 w-7 lg:hidden shrink-0" />
              <div className="min-w-0">
                <RevealText as="h1" className="block text-lg sm:text-xl font-semibold tracking-[-0.01em] text-[var(--ta-ink)] truncate">
                  {title}
                </RevealText>
                {subtitle && (
                  <p className="hidden sm:block text-xs text-[var(--ta-ink-muted)] truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="header-actions flex flex-wrap items-center gap-2.5">
              <nav aria-label="Mobile navigation" className="flex flex-wrap lg:hidden items-center gap-1.5">
                {showDashboardLink && (
                  <Link
                    href="/dashboard"
                    aria-current={active === "dashboard" ? "page" : undefined}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active === "dashboard"
                        ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                        : "text-[var(--ta-ink-secondary)] border border-[var(--ta-border)]"
                    }`}
                  >
                    Dashboard
                  </Link>
                )}
                {showChatLink && (
                  <Link
                    href="/chat"
                    aria-current={active === "chat" ? "page" : undefined}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active === "chat"
                        ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                        : "text-[var(--ta-ink-secondary)] border border-[var(--ta-border)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Chat
                      <ChatNavBadge me={me} />
                    </span>
                  </Link>
                )}
                {showAdminLink && (
                  <Link
                    href="/admin"
                    aria-current={active === "admin" ? "page" : undefined}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active === "admin"
                        ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                        : "text-[var(--ta-ink-secondary)] border border-[var(--ta-border)]"
                    }`}
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/profile"
                  aria-current={active === "profile" ? "page" : undefined}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active === "profile"
                      ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                      : "text-[var(--ta-ink-secondary)] border border-[var(--ta-border)]"
                  }`}
                >
                  Profile
                </Link>
              </nav>

              <span className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ta-border)] bg-[var(--ta-canvas)] px-3 text-xs font-medium text-[var(--ta-ink-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ta-brand)]" />
                {teamLabel(me.team)} team
              </span>

              <ThemeToggle />
              <NotificationMenu me={me} />

              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-2.5 pl-2.5 border-l border-[var(--ta-border)] hover:opacity-85 transition-opacity"
              >
                <Avatar name={me.name} src={me.avatar_url} size="md" />
                <div className="hidden xl:block text-xs">
                  <div className="font-semibold text-[var(--ta-ink)] leading-tight">{me.name}</div>
                  <div className="text-[11px] text-[var(--ta-ink-muted)] leading-tight">
                    {me.job_title || roleLabel(me.role)}
                  </div>
                </div>
              </Link>

              <form action={logout} className="mobile-signout lg:hidden">
                <button
                  type="submit"
                  aria-label="Sign out"
                  className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-canvas)] cursor-pointer"
                >
                  <LogoutIcon className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </form>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
