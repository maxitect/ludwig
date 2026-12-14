import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { relations } from "../../src/db/relations";
import { serviceAccountKeySchema } from "../../src/env";
import { importSearchPerformance, safeError } from "../../src/lib/data/search-console";
import { createSearchConsole } from "../../src/lib/search-console";
import { verifyFullSsl } from "../../src/utils/verify-full-ssl";

/**
 * One-off backfill of the Search Console history (T267): every final day the API still holds, written, one row set
 * per day, into the database named by `--database-url`. There is no default target: a run without it stops. A re-run
 * changes nothing. The service account's key comes from `--key-file`, else `GOOGLE_SEARCH_CONSOLE_KEY`, and is
 * never printed.
 *
 *   pnpm search:backfill --database-url postgres://ludwig:ludwig@localhost:5432/ludwig --key-file ~/key.json
 */
function argument(name: string) {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
}

function stop(message: string): never {
  console.error(`search-console-backfill: ${message}`);
  process.exit(1);
}

const databaseUrl =
  argument("--database-url") ??
  stop("pass the target with --database-url <connection string>. There is no default.");

function readKey() {
  const file = argument("--key-file");
  const raw = file ? readFileSync(file, "utf8") : process.env.GOOGLE_SEARCH_CONSOLE_KEY;
  if (!raw) stop("pass the service account key with --key-file <path> or GOOGLE_SEARCH_CONSOLE_KEY.");
  try {
    return serviceAccountKeySchema.parse(JSON.parse(raw));
  } catch {
    // The parser's own message would quote the key.
    stop("that is not a service account JSON key.");
  }
}

const api = createSearchConsole(readKey());
const pool = new Pool({ connectionString: verifyFullSsl(databaseUrl) });
const target = drizzle({ client: pool, relations });

importSearchPerformance(api, { client: target, everything: true })
  .then((days) =>
    console.log(
      `search-console-backfill: ${days.length} day(s), ${days[0] ?? "none"} to ${days.at(-1) ?? "none"} ` +
        `into ${new URL(databaseUrl).host}`,
    ),
  )
  .catch((error) => {
    console.error(safeError("backfill", error).message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
