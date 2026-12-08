"use client";

import { useState } from "react";
import { login } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import { AlertIcon, EyeIcon, EyeOffIcon, PlanoLogo } from "@/components/Icons";
import { StatusGlyph } from "@/components/StatusGlyph";
import RevealText from "@/components/motion/RevealText";
import StaggerIn from "@/components/motion/StaggerIn";
import MagneticButton from "@/components/motion/MagneticButton";

const taskStages = [
  { status: "todo", label: "To do", tone: "border-[var(--ta-border)] bg-[var(--ta-surface-subtle)]" },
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
          className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-3 ${tone} ${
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
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[var(--ta-surface)] relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Left Sign-in Column */}
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-[var(--ta-surface)]">
        <div className="w-full max-w-[26rem] mx-auto">
          <div className="mb-8 lg:hidden">
            <PlanoLogo size="md" />
          </div>

          <div className="mb-7">
            <RevealText as="h1" className="block text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[var(--ta-ink)]">
              Sign in to Plano
            </RevealText>
            <p className="text-sm leading-relaxed text-[var(--ta-ink-muted)] mt-2">
              Pick up your work, check progress, and keep your team in sync.
            </p>
          </div>

          <form action={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-employee-id"
                className="block text-sm font-medium text-[var(--ta-ink-secondary)] mb-1.5"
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
                className="block text-sm font-medium text-[var(--ta-ink-secondary)] mb-1.5"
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
                  className="absolute inset-y-0 right-0 flex items-center px-3.5 text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs font-medium text-[var(--ta-blocked)]"
              >
                <AlertIcon className="h-4 w-4 shrink-0 mt-0.5" />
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
          </form>

          <p className="text-xs leading-relaxed text-[var(--ta-ink-muted)] mt-6">
            Forgot your password? Ask your Manager or Admin to reset it.
          </p>
          <div className="mt-8 border-t border-[var(--ta-border-subtle)] pt-4 lg:hidden">
            <p className="mb-2.5 text-[11px] font-medium text-[var(--ta-ink-muted)]">
              Work moves through
            </p>
            <TaskWorkflowPreview compact />
          </div>
        </div>
      </section>

      {/* Right Deep Brand-Slate Showcase Panel */}
      <section className="login-showcase hidden lg:flex flex-col justify-between bg-[var(--ta-dark-panel)] text-white p-12 relative overflow-hidden">

        <div className="relative z-10">
          <PlanoLogo tone="on-dark" size="md" />
        </div>

        <div className="relative z-10 max-w-lg mx-auto space-y-6">
          <RevealText as="h2" className="block text-center text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-white">
            Clarity from assignment to done.
          </RevealText>
          <p className="max-w-md mx-auto text-center text-sm leading-relaxed text-[#c2c9d6]">
            Give every task an owner, a priority, and a visible path to completion.
          </p>

          <StaggerIn className="login-workflow">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <span className="text-xs font-semibold text-white">Task workflow</span>
              <span className="text-[11px] text-[#98a2b3]">One shared view</span>
            </div>
            <TaskWorkflowPreview />
          </StaggerIn>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#b3bdcc] border-t border-white/10 pt-5">
          <span>Employee access</span>
          <span>Team workload</span>
          <span>Role-based permissions</span>
        </div>
      </section>
    </main>
  );
}
