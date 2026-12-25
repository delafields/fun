import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

// Upstash deletes a free database after about 30 days with no requests.
// Vercel calls this route each day (see vercel.json), so that does not occur.
export async function GET() {
  await redis.set("keepalive", new Date().toISOString());
  return Response.json({ ok: true });
}
