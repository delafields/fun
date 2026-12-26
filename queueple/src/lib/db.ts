import { Pool, QueryResultRow } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  idleTimeoutMillis: 10_000,
});

// Neon closes idle connections when it sleeps. The pool opens a new one on the
// next query. Without this handler, the closed connection stops the process.
pool.on("error", (e) => console.warn("Idle database connection closed:", e.message));

let ready: Promise<unknown> | null = null;

// The app makes its own tables, so a new empty database works immediately.
// The lock stops two servers that make the tables at the same time.
function ensureTables() {
  ready ??= pool
    .query(
      `BEGIN;
       SELECT pg_advisory_xact_lock(727274);
       CREATE TABLE IF NOT EXISTS couples (
         code text PRIMARY KEY,
         data jsonb NOT NULL,
         updated_at timestamptz NOT NULL DEFAULT now()
       );
       CREATE TABLE IF NOT EXISTS attempts (
         key text PRIMARY KEY,
         count int NOT NULL,
         expires_at timestamptz NOT NULL
       );
       COMMIT;`
    )
    .catch((e) => {
      ready = null; // try again on the next request
      throw e;
    });
  return ready;
}

export async function query<T extends QueryResultRow>(text: string, values: unknown[]) {
  await ensureTables();
  return pool.query<T>(text, values);
}
