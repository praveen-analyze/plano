"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import { profilesCollection } from "@/lib/db";

const MAX_AVATAR_BYTES = 220_000;
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export async function updateOwnAvatar(avatarDataUrl: string | null) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };

  let sanitized: string | null = null;
  if (avatarDataUrl !== null && avatarDataUrl.trim() !== "") {
    const trimmed = avatarDataUrl.trim();
    if (!DATA_IMAGE_RE.test(trimmed)) {
      return { error: "Please upload a valid PNG, JPG, or WebP image." };
    }
    if (trimmed.length > MAX_AVATAR_BYTES) {
      return { error: "Image is too large after compression. Choose a smaller photo." };
    }
    sanitized = trimmed;
  }

  const profiles = await profilesCollection();
  await profiles.updateOne(
    { _id: new ObjectId(me.id) },
    { $set: { avatar_url: sanitized } }
  );

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true, avatar_url: sanitized };
}

export async function updateOwnProfileInfo(formData: FormData) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };

  const name = String(formData.get("name") || "").trim().slice(0, 100);
  const jobTitle = String(formData.get("job_title") || "").trim().slice(0, 80);
  const email = String(formData.get("email") || "").trim().slice(0, 120);
  const phone = String(formData.get("phone") || "").trim().slice(0, 40);
  const location = String(formData.get("location") || "").trim().slice(0, 100);
  const bio = String(formData.get("bio") || "").trim().slice(0, 300);
  const timezone = String(formData.get("timezone") || "").trim().slice(0, 60);

  if (!name) {
    return { error: "Name cannot be empty." };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }

  const profiles = await profilesCollection();
  await profiles.updateOne(
    { _id: new ObjectId(me.id) },
    {
      $set: {
        name,
        job_title: jobTitle,
        email,
        phone,
        location,
        bio,
        timezone: timezone || "Asia/Kolkata (IST)",
      },
    }
  );

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true };
}

export async function changeOwnPassword(formData: FormData) {
  const me = await getCurrentUser();
  if (!me) return { error: "Not signed in." };

  const currentPassword = String(formData.get("current_password") || "");
  const newPassword = String(formData.get("new_password") || "");
  const confirmPassword = String(formData.get("confirm_password") || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "All password fields are required." };
  }
  if (newPassword.length < 4) {
    return { error: "New password should be at least 4 characters." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "New password and confirmation do not match." };
  }

  const profiles = await profilesCollection();
  const doc = await profiles.findOne({ _id: new ObjectId(me.id) });
  if (!doc) return { error: "Account not found." };

  const matches = await bcrypt.compare(currentPassword, doc.password_hash);
  if (!matches) {
    return { error: "Current password is incorrect." };
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  await profiles.updateOne(
    { _id: doc._id },
    { $set: { password_hash: nextHash } }
  );

  revalidatePath("/profile");
  return { success: true };
}

