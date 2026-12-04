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
  return new MongoClient(uri).connect();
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
  return client.db(dbName);
}
