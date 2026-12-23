import { pathToFileURL } from "node:url";
import { sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { E2E_EMAIL_DOMAIN } from "../src/config/email";
import { verifyFullSsl } from "../src/utils/verify-full-ssl";

/** Neon's id for production `main` (`neonctl branches list`). A preview build that meets it stops. */
export const PRODUCTION_BRANCH_ID = "br-green-field-zabr2lmo";

type Guard = { run: true } | { run: false; fail: boolean; reason: string };

/**
 * Whether the build may scrub this database. It must be a Vercel preview build on a Neon branch that is not production
 * `main`. Anything else is skipped, except a preview that cannot prove it is on a branch (or is on `main`), which fails
 * the build rather than risk serving a copy of real accounts.
 */
export function scrubGuard({
  vercelEnv,
  branchId,
}: {
  vercelEnv: string | undefined;
  branchId: string | null;
}): Guard {
  if (vercelEnv !== "preview") {
    return { run: false, fail: false, reason: `VERCEL_ENV is ${vercelEnv ?? "unset"}, not preview` };
  }
  if (branchId === null) {
    return { run: false, fail: true, reason: "the database is not a Neon branch" };
  }
  if (branchId === PRODUCTION_BRANCH_ID) {
    return { run: false, fail: true, reason: "a preview build is pointed at production main" };
  }
  return { run: true };
}

/**
 * Removes every account except the owner's (a row in `admins`) and the `@e2e.test` test accounts, which takes their
 * sessions, history and settings with it, then the rows no account owns that hold personal data: reminder and morning-email
 * addresses, visitor ids and consent records, tokens and limiter counters (IP addresses), and feedback from signed-out senders.
 * Events stay; they hold no personal data
 * once their visitor ids go.
 */
export async function scrubAccounts(client: { execute(query: SQL): Promise<unknown> }) {
  const statements = [
    sql`delete from feedback where user_id is null`,
    sql`delete from "user" where id not in (select user_id from admins) and email not like ${`%@${E2E_EMAIL_DOMAIN}`}`,
    sql`delete from trail_reminders`,
    sql`delete from daily_subscribers`,
    sql`delete from visitors`,
    sql`delete from consent_records`,
    sql`delete from verification`,
    sql`delete from rate_limit`,
  ];
  for (const statement of statements) await client.execute(statement);
}

async function main() {
  const pool = new Pool({
    connectionString: verifyFullSsl(process.env.DATABASE_URL_UNPOOLED!),
  });
  try {
    const db = drizzle({ client: pool });
    const { rows } = await db.execute<{ branch: string | null }>(
      sql`select nullif(current_setting('neon.branch_id', true), '') as branch`,
    );
    const guard = scrubGuard({
      vercelEnv: process.env.VERCEL_ENV,
      branchId: rows[0]?.branch ?? null,
    });
    if (!guard.run) {
      if (guard.fail) throw new Error(`db:scrub-preview refused: ${guard.reason}`);
      console.log(`db:scrub-preview skipped: ${guard.reason}`);
      return;
    }
    await db.transaction((tx) => scrubAccounts(tx));
    console.log("db:scrub-preview: accounts other than the owner's and test accounts removed");
  } finally {
    await pool.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
