import { workerDatabaseUrl } from "./test-database";

/** Runs before each `db` test file, and before anything reads the environment. */
for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
  process.env[key] = workerDatabaseUrl(process.env[key]!, process.env.VITEST_POOL_ID!);
}
