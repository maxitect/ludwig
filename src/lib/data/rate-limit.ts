import "server-only";
import { like, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimit } from "@/db/schema";

/**
 * Counts one hit against `key` in Better Auth's `rate_limit` table, the same database-backed store the auth
 * endpoints use, so limits survive serverless instances. The window opens at the first hit and the count
 * resets once it has passed. Returns whether the hit is within `max`.
 */
export async function takeRateLimit(
  key: string,
  { windowSeconds, max }: { windowSeconds: number; max: number },
) {
  const now = Date.now();
  const expired = sql`rate_limit.last_request <= ${now - windowSeconds * 1000}`;
  const { rows } = await db.execute<{ count: number }>(sql`
    insert into rate_limit (key, count, last_request)
    values (${key}, 1, ${now})
    on conflict (key) do update set
      count = case when ${expired} then 1 else rate_limit.count + 1 end,
      last_request = case when ${expired} then ${now} else rate_limit.last_request end
    returning count
  `);
  return Number(rows[0]?.count) <= max;
}

/** Deletes every counter whose key starts with `prefix`, which must hold no `%` or `_`. */
export async function clearRateLimits(prefix: string) {
  await db.delete(rateLimit).where(like(rateLimit.key, `${prefix}%`));
}
