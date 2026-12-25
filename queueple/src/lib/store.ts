import { redis } from "@/lib/redis";
import { CoupleData } from "@/lib/types";

const WINDOW = 60 * 15; // 15 minutes
const MAX_MISSES = 20; // wrong couple codes per IP in one window
const MAX_BAD_PINS = 10; // wrong PINs per couple in one window

const coupleKey = (code: string) => `couple:${code}`;

async function count(key: string) {
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, WINDOW);
}

/**
 * Loads a couple, or returns the error Response to send.
 * A 6-digit code can be guessed, so an IP with too many wrong codes is blocked
 * before the lookup result is used.
 */
export async function loadCouple(req: Request, code: string): Promise<CoupleData | Response> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const missKey = `misses:${ip}`;
  const [raw, misses] = await redis.mget<[CoupleData | string | null, number | null]>(
    coupleKey(code),
    missKey
  );

  if (Number(misses) >= MAX_MISSES) {
    return Response.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  }
  if (!raw) {
    await count(missKey);
    return Response.json({ error: "Invalid code. Check with your partner!" }, { status: 404 });
  }
  return typeof raw === "string" ? JSON.parse(raw) : raw;
}

// Couples have no expiry date, so a list stays even if nobody opens it for years.
// A write also removes the expiry date that older versions of the app set.
export async function saveCouple(data: CoupleData) {
  await redis.set(coupleKey(data.code), JSON.stringify(data));
}

/** Saves a new couple only if the code is free. Returns false if it is taken. */
export async function createCouple(data: CoupleData) {
  return (await redis.set(coupleKey(data.code), JSON.stringify(data), { nx: true })) !== null;
}

/** Removes the expiry date from a couple that an older version saved. */
export async function keepCouple(code: string) {
  await redis.persist(coupleKey(code));
}

export async function pinIsLocked(code: string) {
  return Number(await redis.get(`badpins:${code}`)) >= MAX_BAD_PINS;
}

export async function countBadPin(code: string) {
  await count(`badpins:${code}`);
}
