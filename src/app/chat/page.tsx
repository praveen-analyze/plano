import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import TeamChat from "@/components/TeamChat";
import { getConversations } from "@/app/actions/chat";
import { getCurrentUser } from "@/lib/auth";
import { profileToJSON, profilesCollection } from "@/lib/db";
import type { Profile } from "@/lib/types";

export default async function ChatPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  if (me.role === "admin") redirect("/admin");

  const [teammateDocs, { conversations }] = await Promise.all([
    profilesCollection().then((profiles) =>
      profiles.find({ team: me.team, role: { $ne: "admin" } }).sort({ name: 1 }).toArray()
    ),
    getConversations(),
  ]);
  const teammates: Profile[] = teammateDocs.map(profileToJSON);

  return (
    <AppShell
      me={me}
      title="Team Chat"
      subtitle="Message the whole team, a group, or a teammate directly"
      active="chat"
    >
      <TeamChat me={me} teammates={teammates} initialConversations={conversations ?? []} />
    </AppShell>
  );
}
