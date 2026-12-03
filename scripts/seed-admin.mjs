// One-time setup script: creates the first Admin / Owner-Manager account.
// Run this once, after you've created your MongoDB database and run init-db.mjs.
//
// Usage:
//   node scripts/seed-admin.mjs EMP001 "Your Name" yourpassword
//
// Requires MONGODB_URI (and optionally MONGODB_DB) in .env.local.

import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";

// Load .env.local manually so this plain Node script can see the keys too.
try {
  const envFile = readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
  envFile.split("\n").forEach((line) => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) process.env[match[1].trim()] ??= match[2].trim();
  });
} catch {
  // .env.local not found; assume env vars are already set in the shell.
}

const [employeeId, name, password] = process.argv.slice(2);

if (!employeeId || !name || !password) {
  console.error('Usage: node scripts/seed-admin.mjs EMP001 "Your Name" yourpassword');
  process.exit(1);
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
  const profiles = db.collection("profiles");

  await profiles.createIndex(
    { employee_id_lower: 1 },
    { unique: true, name: "employee_id_lower_unique" }
  );

  const employeeIdLower = employeeId.trim().toLowerCase();
  const existing = await profiles.findOne({ employee_id_lower: employeeIdLower });
  if (existing) {
    console.error(`An account with Employee ID "${employeeId}" already exists.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await profiles.insertOne({
    employee_id: employeeId,
    employee_id_lower: employeeIdLower,
    password_hash: passwordHash,
    name,
    team: "seo",
    role: "owner_manager",
    is_admin: true,
    tl_sees_self_assigned: true,
    created_at: new Date(),
  });

  console.log(`Admin account created. Log in with Employee ID "${employeeId}" and your password.`);
} finally {
  await client.close();
}
