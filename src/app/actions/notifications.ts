"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { profilesCollection } from "@/lib/db";
import { getAssignmentNotificationsFor } from "@/lib/notifications";

// Polled by the header bell every minute — fetching just the notification
// payload instead of router.refresh()-ing (and re-running) the whole page.
export async function getAssignmentNotifications() {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not authorized." };
  const data = await getAssignmentNotificationsFor(me);
  return { success: true, ...data };
}

export async function markAssignmentsRead(through: string) {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not authorized." };
  const date = new Date(through);
  if (!Number.isFinite(+date) || +date > Date.now()) return { error: "Invalid notification date." };
  const profiles = await profilesCollection();
  await profiles.updateOne({ _id: new ObjectId(me.id) }, { $max: { notifications_seen_at: date } });
  revalidatePath("/dashboard");
  return { success: true };
}
