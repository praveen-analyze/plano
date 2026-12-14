import type { ReactNode } from "react";
import Link from "next/link";
import type { Profile } from "@/lib/types";
import { logout } from "@/app/actions/auth";
import { roleLabel, teamLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import ChatNavBadge from "@/components/ChatNavBadge";
import NavLink from "@/components/NavLink";
import NotificationMenu from "@/components/NotificationMenu";
import SignOutButton from "@/components/SignOutButton";
import ThemeToggle from "@/components/ThemeToggle";
import RevealText from "@/components/motion/RevealText";
import PageTransition from "@/components/motion/PageTransition";
import {
  ChatNavIcon,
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
    <div className="workspace-shell min-h-screen flex flex-col lg:flex-row">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <PageTransition />

      {/* V22 icon rail — floating dark-green pill column */}
      <aside className="rail hidden lg:flex" aria-label="Workspace">
        <Link
          href={showDashboardLink ? "/dashboard" : "/admin"}
          aria-label="Plano home"
          title="Plano"
          className="mb-3 inline-flex items-center justify-center transition-transform hover:scale-105"
        >
          <PlanoMark tone="on-dark" className="h-7 w-7" />
        </Link>

        <nav aria-label="Workspace navigation" className="flex flex-col items-center gap-1.5">
          {showDashboardLink && (
            <NavLink href="/dashboard" current={active === "dashboard"} className="rail-link">
              <span title="Dashboard" className="inline-flex">
                <TasksNavIcon className="h-5 w-5" />
              </span>
              <span className="sr-only">Dashboard</span>
            </NavLink>
          )}

          {showChatLink && (
            <NavLink href="/chat" current={active === "chat"} className="rail-link">
              <span title="Team Chat" className="inline-flex">
                <ChatNavIcon className="h-5 w-5" />
              </span>
              <span className="sr-only">Team Chat</span>
              <span className="absolute right-0 top-0">
                <ChatNavBadge me={me} />
              </span>
            </NavLink>
          )}

          {showAdminLink && (
            <NavLink href="/admin" current={active === "admin"} className="rail-link">
              <span title="Team Admin" className="inline-flex">
                <UsersNavIcon className="h-5 w-5" />
              </span>
              <span className="sr-only">Team Admin</span>
            </NavLink>
          )}

          <NavLink href="/profile" current={active === "profile"} className="rail-link">
            <span title="User Profile" className="inline-flex">
              <ProfileUserIcon className="h-5 w-5" />
            </span>
            <span className="sr-only">User Profile</span>
          </NavLink>
        </nav>

        <div className="mt-auto flex flex-col items-center gap-3">
          <span className="h-px w-7 bg-white/15" aria-hidden="true" />
          <Link
            href="/profile"
            title={`${me.name} · ${me.job_title ? `${me.job_title} · ` : ""}${roleLabel(me.role)}`}
            aria-label={`Profile — ${me.name}`}
            className="inline-flex rounded-full ring-2 ring-[var(--ta-mint-bright)]/50 ring-offset-2 ring-offset-[#0a2e25] transition-transform hover:scale-105"
          >
            <Avatar name={me.name} src={me.avatar_url} size="md" />
          </Link>
          <span className="px-1 text-center font-mono text-[9px] leading-tight text-[#9fc3b2]">
            {me.employee_id}
          </span>
          <form action={logout} className="inline-flex">
            <SignOutButton rail />
          </form>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="workspace-header sticky top-0 z-20 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <PlanoMark className="mt-1 h-7 w-7 lg:hidden shrink-0" />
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
              <nav aria-label="Mobile navigation" className="mobile-nav-scroll flex min-w-0 max-w-full items-center gap-1.5 overflow-x-auto lg:hidden">
                {showDashboardLink && (
                  <NavLink href="/dashboard" current={active === "dashboard"} className="mobile-nav-pill">
                    Dashboard
                  </NavLink>
                )}
                {showChatLink && (
                  <NavLink href="/chat" current={active === "chat"} className="mobile-nav-pill">
                    <span className="inline-flex items-center gap-1">
                      Chat
                      <ChatNavBadge me={me} />
                    </span>
                  </NavLink>
                )}
                {showAdminLink && (
                  <NavLink href="/admin" current={active === "admin"} className="mobile-nav-pill">
                    Admin
                  </NavLink>
                )}
                <NavLink href="/profile" current={active === "profile"} className="mobile-nav-pill">
                  Profile
                </NavLink>
              </nav>

              <span className="header-pill hidden md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ta-accent)] shadow-[0_0_8px_rgba(47,191,143,0.9)]" />
                {teamLabel(me.team)} team
              </span>

              <ThemeToggle />
              <NotificationMenu me={me} />

              <Link
                href="/profile"
                className="header-pill hidden sm:inline-flex lg:hidden"
                title={me.name}
              >
                <Avatar name={me.name} src={me.avatar_url} size="xs" />
                <span className="max-w-28 truncate font-semibold text-[var(--ta-ink)]">{me.name}</span>
              </Link>

              <form action={logout} className="mobile-signout lg:hidden">
                <SignOutButton compact />
              </form>
            </div>
          </div>
        </header>

        <main id="main-content" className="workspace-content flex-1 px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
