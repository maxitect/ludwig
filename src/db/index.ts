import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/env";
import { verifyFullSsl } from "@/utils/verify-full-ssl";
import { relations } from "./relations";

const pool = new Pool({
  connectionString: verifyFullSsl(env.DATABASE_URL),
  max: 5,
  idleTimeoutMillis: 5_000,
});

/**
 * An idle connection the server closes (Neon suspending, a frozen instance) is emitted here after the pool has dropped
 * it; with no listener Node ends the process. A query that fails still reports through the request that ran it.
 */
pool.on("error", (error) => {
  console.warn(`Database: an idle connection was dropped (${error.message}).`);
});

if (process.env.VERCEL) {
  attachDatabasePool(pool);
}

export const db = drizzle({
  client: pool,
  relations,
});
