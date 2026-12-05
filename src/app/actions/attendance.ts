"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { attendanceCollection } from "@/lib/db";
import { istDateKey } from "@/lib/attendance";

// Admin accounts have no task board and don't clock in, same as chat/dashboard.
export async function checkIn() {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not authorized." };

  const now = new Date();
  const date = istDateKey(now);
  const attendance = await attendanceCollection();
  try {
    // First check-in of the day wins; a repeat tap (or a second tab) is a no-op.
    await attendance.updateOne(
      { user_id: new ObjectId(me.id), date },
      { $setOnInsert: { team: me.team, check_in: now, check_out: null } },
      { upsert: true }
    );
  } catch (error) {
    // Two simultaneous first taps race on the unique (user, date) index.
    if ((error as { code?: number }).code !== 11000) throw error;
  }

  const record = await attendance.findOne({ user_id: new ObjectId(me.id), date });
  revalidatePath("/dashboard");
  return {
    success: true,
    check_in: record ? record.check_in.toISOString() : now.toISOString(),
    check_out: record?.check_out ? record.check_out.toISOString() : null,
  };
}

export async function checkOut() {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return { error: "Not authorized." };

  const date = istDateKey();
  const attendance = await attendanceCollection();
  const filter = { user_id: new ObjectId(me.id), date };
  const record = await attendance.findOne(filter);
  if (!record) return { error: "Check in first." };
  if (record.check_out) return { error: "You've already checked out today." };

  const now = new Date();
  await attendance.updateOne({ ...filter, check_out: null }, { $set: { check_out: now } });

  revalidatePath("/dashboard");
  return { success: true, check_in: record.check_in.toISOString(), check_out: now.toISOString() };
}
