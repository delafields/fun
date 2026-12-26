import { query } from "@/lib/db";
import { CoupleData } from "@/lib/types";

const MAX_MISSES = 20; // wrong couple codes per IP in 15 minutes
const MAX_BAD_PINS = 10; // wrong PINs per couple in 15 minutes

async function countAttempt(key: string) {
  await query(
    `INSERT INTO attempts (key, count, expires_at)
     VALUES ($1, 1, now() + interval '15 minutes')
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN attempts.expires_at < now() THEN 1 ELSE attempts.count + 1 END,
       expires_at = CASE WHEN attempts.expires_at < now() THEN excluded.expires_at ELSE attempts.expires_at END`,
    [key]
  );
  // Do not keep IP addresses after the window ends
  await query("DELETE FROM attempts WHERE expires_at < now()", []);
}

/**
 * Loads a couple, or returns the error Response to send.
 * A 6-digit code can be guessed, so an IP with too many wrong codes is blocked
 * before the lookup result is used.
 */
export async function loadCouple(req: Request, code: string): Promise<CoupleData | Response> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const missKey = `misses:${ip}`;
  const { rows } = await query<{ data: CoupleData | null; misses: number | null }>(
    `SELECT
       (SELECT data FROM couples WHERE code = $1) AS data,
       (SELECT count FROM attempts WHERE key = $2 AND expires_at > now()) AS misses`,
    [String(code), missKey]
  );
  const { data, misses } = rows[0];

  if ((misses ?? 0) >= MAX_MISSES) {
    return Response.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  }
  if (!data) {
    await countAttempt(missKey);
    return Response.json({ error: "Invalid code. Check with your partner!" }, { status: 404 });
  }
  return data;
}

// Couples have no expiry date, so a list stays even if nobody opens it for years.
export async function saveCouple(data: CoupleData) {
  await query("UPDATE couples SET data = $2, updated_at = now() WHERE code = $1", [
    data.code,
    JSON.stringify(data),
  ]);
}

/** Saves a new couple only if the code is free. Returns false if it is taken. */
export async function createCouple(data: CoupleData) {
  const { rowCount } = await query(
    "INSERT INTO couples (code, data) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [data.code, JSON.stringify(data)]
  );
  return rowCount === 1;
}

export async function pinIsLocked(code: string) {
  const { rows } = await query<{ count: number }>(
    "SELECT count FROM attempts WHERE key = $1 AND expires_at > now()",
    [`badpins:${code}`]
  );
  return (rows[0]?.count ?? 0) >= MAX_BAD_PINS;
}

export async function countBadPin(code: string) {
  await countAttempt(`badpins:${code}`);
}
