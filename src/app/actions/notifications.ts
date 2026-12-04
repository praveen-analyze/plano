"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { profilesCollection } from "@/lib/db";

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
