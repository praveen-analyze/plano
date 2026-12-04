"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { profilesCollection, teamSettingsCollection } from "@/lib/db";
import type { Role, Team } from "@/lib/types";

const VALID_ROLES: Role[] = ["owner_manager", "tl", "worker", "admin"];
const VALID_TEAMS: Team[] = ["seo", "social_media"];
const MAX_NAME_LENGTH = 100;
const MAX_EMPLOYEE_ID_LENGTH = 40;
const MAX_JOB_TITLE_LENGTH = 80;

export async function createEmployee(formData: FormData) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (!me.is_admin) return { error: "Only an Admin can add new team members." };

  const employeeId = String(formData.get("employee_id") || "")
    .trim()
    .slice(0, MAX_EMPLOYEE_ID_LENGTH);
  const name = String(formData.get("name") || "").trim().slice(0, MAX_NAME_LENGTH);
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "worker") as Role;
  const jobTitle = String(formData.get("job_title") || "").trim().slice(0, MAX_JOB_TITLE_LENGTH);
  const email = String(formData.get("email") || "").trim().slice(0, 120);
  const phone = String(formData.get("phone") || "").trim().slice(0, 40);
  const location = String(formData.get("location") || "").trim().slice(0, 100);
  const isAdmin = formData.get("is_admin") === "on" || role === "admin";
  const canAssignOthers =
    role === "tl" ||
    role === "owner_manager" ||
    (role === "worker" && formData.get("can_assign_others") === "on");

  if (!employeeId || !name || !password) {
    return { error: "Employee ID, name and password are all required." };
  }
  if (password.length < 4) {
    return { error: "Password should be at least 4 characters." };
  }
  if (!VALID_ROLES.includes(role)) {
    return { error: "Invalid role." };
  }

  const profiles = await profilesCollection();

  const existing = await profiles.findOne({ employee_id_lower: employeeId.toLowerCase() });
  if (existing) {
    return { error: "That Employee ID is already taken." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await profiles.insertOne({
    employee_id: employeeId,
    employee_id_lower: employeeId.toLowerCase(),
    password_hash: passwordHash,
    name,
    team: "seo",
    role,
    job_title: jobTitle,
    email,
    phone,
    location,
    bio: "",
    timezone: "Asia/Kolkata (IST)",
    can_assign_others: canAssignOthers,
    is_admin: isAdmin,
    created_at: new Date(),
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateEmployee(formData: FormData) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (!me.is_admin) return { error: "Only an Admin can edit team members." };

  const profileId = String(formData.get("profile_id") || "");
  const name = String(formData.get("name") || "").trim().slice(0, MAX_NAME_LENGTH);
  const team = String(formData.get("team") || "seo") as Team;
  const role = String(formData.get("role") || "worker") as Role;
  const jobTitle = String(formData.get("job_title") || "").trim().slice(0, MAX_JOB_TITLE_LENGTH);
  const email = String(formData.get("email") || "").trim().slice(0, 120);
  const phone = String(formData.get("phone") || "").trim().slice(0, 40);
  const location = String(formData.get("location") || "").trim().slice(0, 100);
  const isAdmin = formData.get("is_admin") === "on" || role === "admin";
  const canAssignOthers =
    role === "tl" ||
    role === "owner_manager" ||
    (role === "worker" && formData.get("can_assign_others") === "on");

  if (!ObjectId.isValid(profileId)) return { error: "Invalid team member." };
  if (!name) return { error: "Name is required." };
  if (!VALID_ROLES.includes(role)) return { error: "Invalid role." };
  if (!VALID_TEAMS.includes(team)) return { error: "Invalid team." };

  const profiles = await profilesCollection();
  const target = await profiles.findOne({ _id: new ObjectId(profileId) });
  if (!target) return { error: "Team member not found." };

  if (target.is_admin && !isAdmin) {
    const otherAdmins = await profiles.countDocuments({
      is_admin: true,
      _id: { $ne: target._id },
    });
    if (otherAdmins === 0) {
      return { error: "Can't remove admin rights from the last remaining Admin." };
    }
  }

  await profiles.updateOne(
    { _id: target._id },
    {
      $set: {
        name,
        team,
        role,
        job_title: jobTitle,
        email,
        phone,
        location,
        can_assign_others: canAssignOthers,
        is_admin: isAdmin,
      },
    }
  );

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { success: true };
}

export async function deleteEmployee(profileId: string) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (!me.is_admin) return { error: "Only an Admin can remove team members." };
  if (!ObjectId.isValid(profileId)) return { error: "Invalid team member." };

  const profiles = await profilesCollection();
  const target = await profiles.findOne({ _id: new ObjectId(profileId) });
  if (!target) return { error: "Team member not found." };

  if (target.is_admin) {
    const otherAdmins = await profiles.countDocuments({
      is_admin: true,
      _id: { $ne: target._id },
    });
    if (otherAdmins === 0) {
      return { error: "Can't delete the last remaining Admin." };
    }
  }

  await profiles.deleteOne({ _id: target._id });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function toggleWorkersCanAssignOthers(team: Team, value: boolean) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };
  if (!me.is_admin) return { error: "Only an Admin can change this setting." };
  if (!VALID_TEAMS.includes(team)) return { error: "Invalid team." };

  const settings = await teamSettingsCollection();
  await settings.updateOne(
    { _id: team },
    { $set: { workers_can_assign_others: value }, $setOnInsert: { tl_sees_self_assigned: true } },
    { upsert: true }
  );

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}
