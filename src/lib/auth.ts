// Session helpers for Server Components / Server Actions.
// Not safe to import from middleware.ts (uses next/headers + MongoDB,
// both Node-only) — middleware imports "@/lib/session" directly instead.

import { cache } from "react";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { profileToJSON, profilesCollection } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import type { Profile } from "@/lib/types";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

// Memoized per request: the page, layout children and in-render server actions
// all ask for the user, and each used to cost its own DB round trip.
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const uid = await verifySessionToken(token);
  if (!uid || !ObjectId.isValid(uid)) return null;

  const profiles = await profilesCollection();
  const doc = await profiles.findOne({ _id: new ObjectId(uid) });
  return doc ? profileToJSON(doc) : null;
});

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await createSessionToken(userId, SESSION_MAX_AGE_SECONDS * 1000);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
