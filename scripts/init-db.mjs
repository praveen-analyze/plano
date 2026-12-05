// One-time setup script: creates the indexes the app relies on, and runs a
// couple of small one-time data migrations for existing databases. Safe to
// run again later (everything here is idempotent).
//
// Usage:
//   node scripts/init-db.mjs
//
// Requires MONGODB_URI (and optionally MONGODB_DB) in .env.local.

import { MongoClient } from "mongodb";
import { readFileSync } from "fs";

try {
  const envFile = readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
  envFile.split("\n").forEach((line) => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) process.env[match[1].trim()] ??= match[2].trim();
  });
} catch {
  // .env.local not found; assume env vars are already set in the shell.
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Missing MONGODB_URI in .env.local");
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB);

  await db
    .collection("profiles")
    .createIndex({ employee_id_lower: 1 }, { unique: true, name: "employee_id_lower_unique" });

  await db.collection("tasks").createIndex({ team: 1, created_at: -1 }, { name: "team_created" });
  await db.collection("tasks").createIndex({ assigned_to: 1 }, { name: "assigned_to" });

  console.log(
    "Indexes created: profiles.employee_id_lower (unique), tasks.team+created_at, tasks.assigned_to"
  );

  await db.collection("tasks").updateMany(
    { status: "blocked" }, { $set: { status: "todo" } }
  );

  await db.collection("tasks").createIndex({ team: 1, "deletion.actor_role": 1, deleted_at: -1, _id: -1 }, { name: "deletion_activity" });

  await db.collection("profiles").createIndex({ team: 1, role: 1 }, { name: "team_role" });
  await db.collection("tasks").createIndex({ team: 1, deleted_at: 1, assigned_to: 1, created_at: -1 }, { name: "team_visible_tasks" });

  // Attendance: one check-in row per person per IST day (also the double-tap guard).
  await db.collection("attendance").createIndex({ user_id: 1, date: 1 }, { unique: true, name: "user_date_unique" });
  await db.collection("attendance").createIndex({ team: 1, date: 1 }, { name: "team_date" });

  // Team chat: conversation lists, message threads, and unread counts.
  await db.collection("chat_conversations").createIndex({ team: 1, member_ids: 1, last_message_at: -1 }, { name: "team_member_recent" });
  await db.collection("chat_messages").createIndex({ conversation_id: 1, created_at: -1 }, { name: "conversation_recent" });
  await db.collection("chat_reads").createIndex({ user_id: 1, conversation_id: 1 }, { name: "user_conversation" });

  // --- Migration: per-profile tl_sees_self_assigned -> one row per team in
  // team_settings. ---
  const profiles = db.collection("profiles");
  const teamSettings = db.collection("team_settings");

  const teams = await profiles.distinct("team");
  for (const team of teams) {
    const existingSetting = await teamSettings.findOne({ _id: team });
    if (existingSetting) continue;

    const sampleProfile = await profiles.findOne(
      { team, tl_sees_self_assigned: { $exists: true } },
      { projection: { tl_sees_self_assigned: 1 } }
    );

    await teamSettings.insertOne({
      _id: team,
      tl_sees_self_assigned: sampleProfile?.tl_sees_self_assigned ?? true,
      workers_can_assign_others: false,
    });
    console.log(`team_settings: created default row for "${team}"`);
  }

  // The setting now lives on team_settings; drop the old per-profile field.
  const unsetResult = await profiles.updateMany(
    { tl_sees_self_assigned: { $exists: true } },
    { $unset: { tl_sees_self_assigned: "" } }
  );
  if (unsetResult.modifiedCount > 0) {
    console.log(
      `Removed the old tl_sees_self_assigned field from ${unsetResult.modifiedCount} profile(s).`
    );
  }

  // --- Migration: the dedicated "admin" role is new. Any account that was
  // set up as owner_manager + is_admin (the only way to get admin rights
  // before this role existed) is now a pure "admin" account instead — it
  // keeps is_admin: true for backward compatibility with that check. ---
  const adminRoleMigration = await profiles.updateMany(
    { role: "owner_manager", is_admin: true },
    { $set: { role: "admin" } }
  );
  if (adminRoleMigration.modifiedCount > 0) {
    console.log(
      `Migrated ${adminRoleMigration.modifiedCount} owner_manager+admin profile(s) to role "admin". ` +
        "Remember to add a working Owner/Manager account from /admin if you still need one."
    );
  }
} finally {
  await client.close();
}
