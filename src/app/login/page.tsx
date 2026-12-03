"use client";

import { useState } from "react";
import { login } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import { AlertIcon, EyeIcon, EyeOffIcon, PlanoLogo, PlanoMark } from "@/components/Icons";
import { StatusGlyph } from "@/components/StatusGlyph";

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
        <div className="w-full max-w-md mx-auto">
          <div className="mb-8 lg:hidden">
            <PlanoLogo size="md" />
          </div>

          <div className="mb-7">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ta-ink)]">
              Sign In
            </h1>
            <p className="text-sm text-[var(--ta-ink-muted)] mt-1.5">
              Enter your Employee ID and password to continue.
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

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-lg bg-[var(--ta-brand)] text-white text-sm font-medium hover:bg-[var(--ta-brand-hover)] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-xs text-[var(--ta-ink-muted)] mt-6">
            Forgot your password? Ask your Manager or Admin to reset it.
          </p>
        </div>
      </section>

      {/* Right Deep Brand-Slate Showcase Panel */}
      <section className="hidden lg:flex flex-col justify-between bg-[var(--ta-dark-panel)] text-white p-12 relative overflow-hidden">
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full opacity-[0.07] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="ta-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#98a2b3" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ta-grid)" />
        </svg>

        <div className="relative z-10">
          <PlanoLogo tone="on-dark" size="md" />
        </div>

        <div className="relative z-10 max-w-md mx-auto text-center space-y-5">
          <PlanoMark tone="on-dark" className="h-14 w-14 mx-auto" />
          <h2 className="text-3xl font-semibold tracking-[-0.02em] text-white">Plano</h2>
          <p className="text-sm leading-relaxed text-[#98a2b3]">
            Plan tasks, estimate effort, attach completion links, and monitor team workload across
            Specialists, Team Leads, and Managers.
          </p>

          <div className="grid grid-cols-2 gap-3 text-left pt-2">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 flex items-center gap-2.5">
              <StatusGlyph status="todo" className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium text-[#e4e7ec]">Queued tasks</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 flex items-center gap-2.5">
              <StatusGlyph status="in_progress" className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium text-[#e4e7ec]">In progress</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 flex items-center gap-2.5">
              <StatusGlyph status="blocked" className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium text-[#e4e7ec]">Flagged blockers</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 flex items-center gap-2.5">
              <StatusGlyph status="done" className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium text-[#e4e7ec]">Completed work</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-center gap-6 text-xs text-[#98a2b3] border-t border-white/10 pt-5">
          <span>Employee ID login</span>
          <span>Kanban &amp; Analytics</span>
          <span>Role-based control</span>
        </div>
      </section>
    </main>
  );
}
