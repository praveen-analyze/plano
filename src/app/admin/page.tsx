import Link from "next/link";
import { redirect } from "next/navigation";
import type { Profile } from "@/lib/types";
import AppShell from "@/components/AppShell";
import ReportingHierarchy from "@/components/ReportingHierarchy";
import AdminForm from "@/components/AdminForm";
import TeamTable from "@/components/TeamTable";
import { getCurrentUser } from "@/lib/auth";
import { profileToJSON, profilesCollection } from "@/lib/db";

export default async function AdminPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");

  if (!me.is_admin) {
    return (
      <AppShell me={me} title="Team Admin" active="admin">
        <div className="ta-card p-6 text-center max-w-md mx-auto mt-8">
          <h2 className="text-lg font-semibold text-[var(--ta-ink)]">Admin access required</h2>
          <p className="text-sm text-[var(--ta-ink-muted)] mt-1">
            Only an Admin can view team settings and roster management.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-block rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] transition-colors"
          >
            Back to dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  const profiles = await profilesCollection();
  const teamDocs = await profiles.find({ team: "seo" }).sort({ _id: 1 }).toArray();
  const team: Profile[] = teamDocs.map(profileToJSON);

  const ownerManagers = team.filter((p) => p.role === "owner_manager");
  const teamLeads = team.filter((p) => p.role === "tl");
  const workers = team.filter((p) => p.role === "worker");
  const admins = team.filter((p) => p.role === "admin");

  return (
    <AppShell
      me={me}
      title="Team Admin"
      subtitle="Manage team members, roles, and per-user assignment permissions"
      active="admin"
    >
      <section className="v22-hero p-6 sm:p-8" aria-label="Team overview">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white sm:text-[2rem]">
              Your team, <span className="serif-accent">at a glance</span>
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              Roles, reporting lines, and who can assign work to whom — all in one place.
            </p>
          </div>
          <div className="stagger-pop flex gap-6 sm:gap-8">
            {[
              { label: "Members", value: team.length },
              { label: "Team leads", value: teamLeads.length },
              { label: "Workers", value: workers.length },
            ].map((s) => (
              <div key={s.label} className="text-left sm:text-right">
                <div className="text-2xl font-semibold tabular-nums text-white">{s.value}</div>
                <div className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-white/50">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ReportingHierarchy
        ownerManagers={ownerManagers}
        teamLeads={teamLeads}
        workers={workers}
        admins={admins}
        totalMembers={team.length}
      />

      <AdminForm />

      <section aria-labelledby="current-team-heading">
        <h2 id="current-team-heading" className="text-lg font-semibold text-[var(--ta-ink)] mb-4">
          Current Team
        </h2>
        <TeamTable team={team} />
      </section>
    </AppShell>
  );
}
