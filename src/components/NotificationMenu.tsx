import type { Profile } from "@/lib/types";
import { getAssignmentNotificationsFor } from "@/lib/notifications";
import AssignmentNotifications from "@/components/AssignmentNotifications";

export default async function NotificationMenu({ me }: { me: Profile }) {
  if (me.role === "admin") return null;
  const { items, unread, through } = await getAssignmentNotificationsFor(me);
  return <AssignmentNotifications items={items} unread={unread} through={through} />;
}
