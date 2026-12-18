import { MongoClient, type Db } from "mongodb";

const dbName = process.env.MONGODB_DB; // optional — falls back to the DB named in the URI path

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI in environment variables. Add it to .env.local.");
  }
  // Warm pool: keeping a couple of sockets open avoids paying the Atlas
  // TLS/handshake cost on the first queries after an idle spell.
  return new MongoClient(uri, {
    minPoolSize: 2,
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5000,
  }).connect();
}

// Indexes for the hot query paths (board filter, notifications, chat counts).
// Memoized: created once per process on first use; failures are non-fatal so
// a permissions hiccup can never take the app down.
let indexesPromise: Promise<void> | undefined;
function ensureIndexes(db: Db): Promise<void> {
  if (!indexesPromise) {
    indexesPromise = (async () => {
      try {
        await Promise.all([
          db.collection("profiles").createIndex({ team: 1, role: 1 }),
          db.collection("profiles").createIndex({ employee_id_lower: 1 }),
          db
            .collection("tasks")
            .createIndex({ team: 1, deleted_at: 1, created_at: -1 }),
          db
            .collection("tasks")
            .createIndex({ assigned_to: 1, team: 1, deleted_at: 1, created_at: -1 }),
          db
            .collection("chat_messages")
            .createIndex({ team: 1, conversation_id: 1, created_at: -1 }),
          db
            .collection("chat_reads")
            .createIndex({ user_id: 1, conversation_id: 1 }),
          db
            .collection("chat_conversations")
            .createIndex({ team: 1, member_ids: 1 }),
          db.collection("attendance").createIndex({ team: 1, date: 1 }),
          db.collection("attendance").createIndex({ user_id: 1, date: 1 }),
          db.collection("tasks").createIndex({ team: 1, assigned_to: 1, deleted_at: 1, created_at: -1 }),
          db.collection("tasks").createIndex({ team: 1, due_date: 1 }),
          db.collection("task_comments").createIndex({ task_id: 1, created_at: 1 }),
          db.collection("task_activities").createIndex({ task_id: 1, created_at: -1 }),
          db.collection("task_templates").createIndex({ team: 1, created_by: 1 }),
          db.collection("saved_filters").createIndex({ user_id: 1, created_at: -1 }),
          db.collection("ai_usage_logs").createIndex({ user_id: 1, created_at: -1 }),
        ]);
      } catch {
        // Index creation is best-effort; queries stay correct without them.
      }
    })();
  }
  return indexesPromise;
}

// Connect lazily, on first actual use, and reuse the client across
// hot-reloads in dev / across invocations in prod. Lazy matters as much as
// reuse here: connecting eagerly at module-evaluation time means merely
// *importing* this file — which Next does while collecting page data at
// build time, even for pages nothing will render yet — requires a live,
// reachable database and a correctly-set MONGODB_URI, or the build itself
// fails. Deferring the connection until getDb() is actually called keeps
// the build independent of database availability.
function getClientPromise(): Promise<MongoClient> {
  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      global._mongoClientPromise = connect();
    }
    return global._mongoClientPromise;
  }

  if (!cachedClientPromise) {
    cachedClientPromise = connect();
  }
  return cachedClientPromise;
}

let cachedClientPromise: Promise<MongoClient> | undefined;

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  const db = client.db(dbName);
  await ensureIndexes(db);
  return db;
}
