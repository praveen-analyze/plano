"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { profilesCollection } from "@/lib/db";

export async function login(formData: FormData) {
  const employeeId = String(formData.get("employeeId") || "").trim();
  const password = String(formData.get("password") || "");

  if (!employeeId || !password) {
    return { error: "Enter your Employee ID and password." };
  }

  const profiles = await profilesCollection();
  const profile = await profiles.findOne({ employee_id_lower: employeeId.toLowerCase() });

  if (!profile || !(await bcrypt.compare(password, profile.password_hash))) {
    return { error: "Employee ID or password is incorrect." };
  }

  await setSessionCookie(profile._id.toString());
  redirect("/dashboard");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}
