import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { fixtureDdl } from "../../puzzles/__fixture/ddl";
import { DB_WORKERS, testDatabaseUrl, workerDatabaseUrl } from "./test-database";

const name = (url: string) => new URL(url).pathname.slice(1);

/**
 * Makes `<admin db>_test` anew and migrates it, then copies it for each worker. Anew, because a run that was stopped
 * leaves its rows behind, and the next one then fails on them.
 */
export default async function setup() {
  const adminUrl = process.env.INTEGRITY_ADMIN_DATABASE_URL!;
  const testUrl = testDatabaseUrl(adminUrl);
  if (!["localhost", "127.0.0.1"].includes(new URL(adminUrl).hostname)) {
    throw new Error("The db tests drop and create databases: DATABASE_URL must point at a local Postgres");
  }

  async function asAdmin(statements: string[]) {
    const admin = new Client({ connectionString: adminUrl });
    await admin.connect();
    try {
      for (const statement of statements) await admin.query(statement);
    } finally {
      await admin.end();
    }
  }

  const testName = name(testUrl);
  await asAdmin([`drop database if exists "${testName}" with (force)`, `create database "${testName}"`]);

  const client = new Client({ connectionString: testUrl });
  await client.connect();
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
    for (const statement of fixtureDdl) await client.query(statement);
  } finally {
    await client.end();
  }

  await asAdmin(
    Array.from({ length: DB_WORKERS }, (_, index) => name(workerDatabaseUrl(testUrl, index + 1))).flatMap((copy) => [
      `drop database if exists "${copy}" with (force)`,
      `create database "${copy}" template "${testName}"`,
    ]),
  );
}
