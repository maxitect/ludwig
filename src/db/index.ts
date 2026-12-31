import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { env } from "@/env";
import { verifyFullSsl } from "@/utils/verify-full-ssl";
import { BoundedClient } from "./bounded-client";
import { relations } from "./relations";
import { stampOutageDigest } from "./stamp-outage";

stampOutageDigest();

const pool = new Pool({
  Client: BoundedClient,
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

/**
 * The pool stops listening to a client while it is checked out, so one lost inside a transaction would end the process
 * too. The work in hand rejects to its caller. The client is released here because Drizzle does not release one whose
 * `begin` fails, which would keep its place in the pool for good; the holder's own release then has nothing to do.
 */
function dropLostClient(this: PoolClient, error: Error) {
  this.release(error);
  this.release = () => {};
}
pool.on("acquire", (client) => client.on("error", dropLostClient));
pool.on("release", (_error, client) => client.off("error", dropLostClient));

if (process.env.VERCEL) {
  attachDatabasePool(pool);
}

export const db = drizzle({
  client: pool,
  relations,
});
