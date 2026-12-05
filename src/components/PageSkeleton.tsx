// Rendered instantly by Next.js (via loading.tsx) the moment navigation
// starts, before the destination page's data has loaded — so a click never
// sits frozen waiting on a server round trip. Deliberately doesn't need
// the signed-in user: that's exactly what isn't available yet here.
import { PlanoMark } from "@/components/Icons";

export default function PageSkeleton() {
  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row bg-[var(--ta-canvas)]" role="status" aria-label="Loading">
      <div className="nav-progress fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[var(--ta-brand-wash)]" aria-hidden="true">
        <div className="nav-progress-bar h-full w-1/3 rounded-full bg-[var(--ta-brand)]" />
      </div>
      {/* Appears only if the page is slow (see .nav-overlay delay), so quick navigations never flash. */}
      <div className="nav-overlay fixed inset-0 z-40 grid place-items-center bg-[var(--ta-canvas)]/75 backdrop-blur-[2px]" aria-hidden="true">
        <div className="plano-loader">
          <div className="grid h-[68px] w-[68px] place-items-center rounded-full bg-[var(--ta-surface)] shadow-sm">
            <PlanoMark className="h-9 w-9" />
          </div>
        </div>
      </div>
      <aside className="hidden lg:flex lg:w-[232px] lg:shrink-0 lg:flex-col bg-[var(--ta-surface)] border-r border-[var(--ta-border)] p-5 gap-6">
        <div className="h-8 w-28 rounded-lg bg-[var(--ta-surface-subtle)] animate-pulse" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-9 rounded-lg bg-[var(--ta-surface-subtle)] animate-pulse" />
          ))}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[var(--ta-surface)] border-b border-[var(--ta-border)] px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="h-6 w-40 rounded-lg bg-[var(--ta-surface-subtle)] animate-pulse" />
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[var(--ta-surface-subtle)] animate-pulse" />
              <div className="h-9 w-9 rounded-full bg-[var(--ta-surface-subtle)] animate-pulse" />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto space-y-5">
            <div className="h-40 rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] animate-pulse" />
            <div className="h-72 rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] animate-pulse" />
          </div>
        </main>
      </div>
    </div>
  );
}
