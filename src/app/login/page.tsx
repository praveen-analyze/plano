"use client";

import { useState } from "react";
import { login } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import { AlertIcon, ArrowRightIcon, EyeIcon, EyeOffIcon, PlanoLogo, PlusIcon } from "@/components/Icons";
import { StatusGlyph } from "@/components/StatusGlyph";
import RevealText from "@/components/motion/RevealText";
import StaggerIn from "@/components/motion/StaggerIn";
import MagneticButton from "@/components/motion/MagneticButton";
import CountUp from "@/components/motion/CountUp";

const taskStages = [
  { status: "todo", label: "To do", tone: "border-[var(--ta-border)] bg-white/70" },
  { status: "in_progress", label: "In progress", tone: "border-[var(--ta-brand-border)] bg-[var(--ta-brand-wash)]" },
  { status: "done", label: "Done", tone: "border-[var(--ta-done-border)] bg-[var(--ta-done-wash)]" },
] as const;

function TaskWorkflowPreview({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="group"
      aria-label="Task workflow: To do, In progress, Done"
      className={`grid grid-cols-3 gap-2 ${compact ? "" : "pt-1"}`}
    >
      {taskStages.map(({ status, label, tone }) => (
        <div
          key={status}
          className={`flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-3 ${tone} ${
            compact ? "justify-center px-2 py-2.5" : "flex-col items-start"
          }`}
        >
          <StatusGlyph status={status} className="h-4 w-4 shrink-0" />
          <span className="truncate text-xs font-medium text-[var(--ta-ink-secondary)]">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}

function MiniMember({ initials, name, tone }: { initials: string; name: string; tone: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold ${tone}`}>
        {initials}
      </span>
      <span className="max-w-16 truncate text-center text-[10px] font-medium leading-tight text-[var(--ta-ink-secondary)]">
        {name}
      </span>
    </div>
  );
}

/* Miniature of the V22 dashboard, previewed on the sign-in panel */
function DashboardPreview() {
  return (
    <StaggerIn className="space-y-3">
      {/* Members */}
      <div className="rounded-3xl bg-white/90 p-4 shadow-[var(--ta-shadow-md)]">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--ta-ink)]">Members</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ta-brand-wash)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ta-brand)]">
            <span className="h-1 w-1 rounded-full bg-[var(--ta-accent)]" /> Whole team
          </span>
        </div>
        <div className="flex items-start justify-between px-1">
          <MiniMember initials="YO" name="You" tone="bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]" />
          <MiniMember initials="TL" name="Team Lead" tone="bg-[var(--ta-peach-wash)] text-[var(--ta-warn)]" />
          <MiniMember initials="OM" name="Owner" tone="bg-[var(--ta-progress-wash)] text-[var(--ta-progress)]" />
          <MiniMember initials="AD" name="Admin" tone="bg-[var(--ta-done-wash)] text-[var(--ta-done)]" />
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0a2e25] text-xs font-bold text-[var(--ta-mint-bright)]">
            +2
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[1.35fr_1fr] gap-3">
        {/* Data / progress */}
        <div className="rounded-3xl bg-white/90 p-4 shadow-[var(--ta-shadow-md)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ta-ink-muted)]">Tasks done</span>
            <ArrowRightIcon className="h-3.5 w-3.5 text-[var(--ta-ink-muted)]" />
          </div>
          <div className="mt-1 text-3xl font-semibold tracking-tight text-[var(--ta-ink)]">
            <CountUp value={104} />
            <span className="text-lg text-[var(--ta-ink-muted)]">%</span>
          </div>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-[var(--ta-surface-subtle)]">
            <span className="h-full w-[58%] rounded-full bg-[var(--ta-accent)]" />
            <span className="h-full w-[26%] bg-[var(--ta-peach)]" />
            <span className="h-full flex-1 bg-[var(--ta-border-strong)]" />
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-medium tabular-nums text-[var(--ta-ink-muted)]">
            <span>58%</span>
            <span>26%</span>
            <span>16%</span>
          </div>
        </div>

        {/* Impact capsule bars */}
        <div className="rounded-3xl bg-white/90 p-4 shadow-[var(--ta-shadow-md)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ta-ink-muted)]">Impact</span>
            <span className="rounded-full bg-[#0a2e25] px-1.5 py-0.5 text-[9px] font-bold text-[var(--ta-mint-bright)]">
              +26%
            </span>
          </div>
          <div className="mt-3 flex h-20 items-end justify-center gap-2.5">
            <span className="capsule-bar h-[55%] max-w-4 bg-[var(--ta-progress-wash)]">
              <i className="bg-[var(--ta-progress)]" style={{ height: "55%", animationDelay: "150ms" }} />
            </span>
            <span className="capsule-bar h-full max-w-4 bg-[var(--ta-brand-wash)]">
              <i className="bg-[#0c3b2e]" style={{ height: "100%", animationDelay: "300ms" }} />
            </span>
            <span className="capsule-bar h-[72%] max-w-4 bg-[var(--ta-peach-wash)]">
              <i className="bg-[var(--ta-peach)]" style={{ height: "72%", animationDelay: "450ms" }} />
            </span>
          </div>
        </div>
      </div>

      {/* Dark pill banner */}
      <div className="flex items-center justify-between rounded-full bg-[#0a2e25] py-2.5 pl-5 pr-2.5 shadow-[var(--ta-shadow-md)]">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">Breakthrough Brainstorm</div>
          <div className="text-[11px] text-white/50">Team sync · 10:00 am</div>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0a2e25]">
          <ArrowRightIcon className="h-4 w-4" />
        </span>
      </div>

      {/* Statistics ticks */}
      <div className="rounded-3xl bg-white/90 p-4 shadow-[var(--ta-shadow-md)]">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--ta-ink)]">Statistics</span>
          <span className="inline-flex rounded-full bg-[#0a2e25] px-2.5 py-1 text-[10px] font-semibold text-[var(--ta-mint-bright)]">
            Weekly
          </span>
        </div>
        <div className="tick-track mt-3" aria-hidden="true">
          {Array.from({ length: 28 }).map((_, i) => (
            <span
              key={i}
              style={{ animationDelay: `${i * 35}ms` }}
              className={`tick-seg ${i < 19 ? "on" : ""} ${i >= 15 && i < 19 ? "alt" : ""}`}
            />
          ))}
        </div>
        <div className="mt-2 text-[11px] text-[var(--ta-ink-muted)]">
          tasks complete this week
        </div>
      </div>
    </StaggerIn>
  );
}

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const result = await login(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <main className="relative grid min-h-screen grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      <div className="fixed left-4 top-4 z-20">
        <ThemeToggle />
      </div>

      {/* Left: sign-in glass card on the gradient */}
      <section className="flex flex-col justify-center px-5 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-[26rem]">
          <div className="mb-8">
            <PlanoLogo size="md" />
          </div>

          <div className="mb-7">
            <h1 className="block text-3xl font-semibold leading-tight tracking-[-0.03em] text-[var(--ta-ink)]">
              Work&rsquo;s always <span className="serif-accent">better</span> together
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ta-ink-muted)]">
              Pick up your work, check progress, and keep your team in sync.
            </p>
          </div>

          <form action={handleSubmit} className="ta-card space-y-5 rounded-[24px] p-6 sm:p-7">
            <div>
              <label
                htmlFor="login-employee-id"
                className="mb-1.5 block text-sm font-medium text-[var(--ta-ink-secondary)]"
              >
                Employee ID
              </label>
              <input
                id="login-employee-id"
                name="employeeId"
                type="text"
                placeholder="1001"
                autoComplete="username"
                required
                className="ta-input h-11 font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-[var(--ta-ink-secondary)]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="ta-input h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3.5 text-[var(--ta-ink-muted)] transition-colors hover:text-[var(--ta-ink)]"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs font-medium text-[var(--ta-blocked)]"
              >
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <MagneticButton className="block w-full" strength={6}>
              <button
                type="submit"
                disabled={loading}
                className="ui-button ui-button-primary h-11 w-full text-sm disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </MagneticButton>

            <p className="text-xs leading-relaxed text-[var(--ta-ink-muted)]">
              Forgot your password? Ask your Manager or Admin to reset it.
            </p>
          </form>

          <div className="mt-6 lg:hidden">
            <p className="mb-2.5 text-[11px] font-medium text-[var(--ta-ink-muted)]">
              Work moves through
            </p>
            <TaskWorkflowPreview compact />
          </div>
        </div>
      </section>

      {/* Right: dark-green V22 showcase panel */}
      <section className="login-showcase relative m-4 hidden flex-col justify-between overflow-hidden rounded-[28px] bg-[var(--ta-dark-panel)] p-10 text-white shadow-[var(--ta-shadow-lg)] lg:flex xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(560px 300px at 88% -5%, rgba(143,245,200,0.16), transparent 60%), radial-gradient(420px 240px at 5% 108%, rgba(242,166,90,0.14), transparent 60%)",
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--ta-peach)] px-3.5 py-1.5 text-xs font-semibold text-[#0a2e25]">
            <PlusIcon className="h-3.5 w-3.5" />
            Add member
          </span>
          <PlanoLogo tone="on-dark" size="sm" />
        </div>

        <div className="relative z-10 mx-auto max-h-full min-h-0 w-full max-w-lg flex-1 space-y-6 overflow-y-auto py-8 pr-1">
          <div>
            <RevealText as="h2" className="block text-3xl font-semibold leading-tight tracking-[-0.03em] text-white">
              Clarity from assignment to done.
            </RevealText>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              Give every task an owner, a priority, and a visible path to completion.
            </p>
          </div>
          <DashboardPreview />
        </div>

        <div className="login-workflow relative z-10">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <span className="text-xs font-semibold text-white">Task workflow</span>
            <span className="text-[11px] text-white/50">One shared view</span>
          </div>
          <TaskWorkflowPreview />
        </div>
      </section>
    </main>
  );
}
