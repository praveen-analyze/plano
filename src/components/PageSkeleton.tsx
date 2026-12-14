// Rendered instantly by Next.js (via loading.tsx) the moment navigation
// starts, before the destination page's data has loaded — so a click never
// sits frozen waiting on a server round trip. Deliberately doesn't need
// the signed-in user: that's exactly what isn't available yet here.
import { PlanoMark } from "@/components/Icons";

export default function PageSkeleton() {
  return (
    <div className="workspace-shell relative min-h-screen flex flex-col lg:flex-row" role="status" aria-label="Loading">
      {/* Appears only if the page is slow (see .nav-overlay delay), so quick navigations never flash. */}
      <div className="nav-overlay fixed inset-0 z-40 grid place-items-center bg-[var(--ta-canvas)]/60 backdrop-blur-[2px]" aria-hidden="true">
        <div className="plano-loader">
          <div className="grid h-[68px] w-[68px] place-items-center rounded-full bg-[var(--ta-surface)] shadow-sm">
            <PlanoMark className="h-9 w-9" />
          </div>
        </div>
      </div>
      <div className="hidden lg:block p-4 pr-0">
        <div className="flex h-[calc(100dvh-32px)] w-[68px] flex-col items-center gap-3 rounded-full bg-[#0a2e25] py-5 shadow-[var(--ta-shadow-md)]">
          <div className="h-7 w-7 rounded-full bg-white/15 animate-pulse" />
          <div className="mt-4 space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-11 w-11 rounded-full bg-white/10 animate-pulse" />
            ))}
          </div>
          <div className="mt-auto h-9 w-9 rounded-full bg-white/15 animate-pulse" />
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-4 sm:px-6 lg:px-8 py-3.5">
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
