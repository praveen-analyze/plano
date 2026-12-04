import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import ProfileView from "@/components/ProfileView";
import { getCurrentUser } from "@/lib/auth";

export default async function ProfilePage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");

  return (
    <AppShell
      me={me}
      title="User Profile"
      subtitle="Manage your profile picture, personal details, and account security"
      active="profile"
    >
      <ProfileView me={me} />
    </AppShell>
  );
}

