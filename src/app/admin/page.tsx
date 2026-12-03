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
      <ReportingHierarchy
        ownerManagers={ownerManagers}
        teamLeads={teamLeads}
        workers={workers}
        admins={admins}
        totalMembers={team.length}
      />

      <AdminForm />

      <section aria-labelledby="current-team-heading">
        <h2 id="current-team-heading" className="text-base font-semibold text-[var(--ta-ink)] mb-3">
          Current Team
        </h2>
        <TeamTable team={team} />
      </section>
    </AppShell>
  );
}
