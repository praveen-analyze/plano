// Rendered instantly by Next.js (via loading.tsx) the moment navigation
// starts, before the destination page's data has loaded — so a click never
// sits frozen waiting on a server round trip. Deliberately doesn't need
// the signed-in user: that's exactly what isn't available yet here.
import Spinner from "@/components/Spinner";

export default function PageSkeleton() {
  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row bg-[var(--ta-canvas)]" role="status" aria-label="Loading">
      <div className="nav-progress fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[var(--ta-brand-wash)]" aria-hidden="true">
        <div className="nav-progress-bar h-full w-1/3 rounded-full bg-[var(--ta-brand)]" />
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
            <div className="flex items-center justify-center gap-2 py-2 text-sm font-medium text-[var(--ta-brand)]">
              <Spinner className="h-5 w-5" />
              <span>Loading...</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
