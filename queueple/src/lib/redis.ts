import { Redis } from "@upstash/redis";

// The Vercel Marketplace integration sets the KV_* names. A database made in
// the Upstash console uses the UPSTASH_* names. Marketplace names go first.
export const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN!,
});
