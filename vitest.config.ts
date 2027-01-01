import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import { DB_WORKERS, testDatabaseUrl } from "./src/db/integrity/test-database";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://ludwig:ludwig@localhost:5432/ludwig";
const unpooledUrl = process.env.DATABASE_URL_UNPOOLED ?? databaseUrl;
process.env.INTEGRITY_ADMIN_DATABASE_URL = unpooledUrl;

const dbTests = [
  "src/db/**/*.test.ts",
  "src/lib/**/*.test.ts",
  "src/puzzles/**/{tables,*-tables,attempt-state,load-attempt-state,check-action}.test.ts",
  "scripts/**/*.test.ts",
];

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    /**
     * Changed files that no test imports and that every test depends on. From this directory and not `**`, which skips
     * dot folders, and a ticket's worktree is inside `.claude/`.
     */
    forceRerunTriggers: [
      ...configDefaults.forceRerunTriggers,
      `${root}{package.json,pnpm-lock.yaml,vitest.config.ts}`,
      `${root}src/db/integrity/{global-setup,worker-database,test-database}.ts`,
    ],
    env: {
      DATABASE_URL: testDatabaseUrl(databaseUrl),
      DATABASE_URL_UNPOOLED: testDatabaseUrl(unpooledUrl),
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET ??
        "test-secret-test-secret-test-secret-1234",
      BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: [...configDefaults.exclude, ...dbTests],
          // Files share the CPU here, so the serial-run defaults (5s, 10s) are too tight.
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
      {
        extends: true,
        test: {
          name: "db",
          include: dbTests,
          maxWorkers: DB_WORKERS,
          // A group of its own, so that the pool ids are 1 to `DB_WORKERS`.
          sequence: { groupOrder: 1 },
          globalSetup: ["src/db/integrity/global-setup.ts"],
          setupFiles: ["src/db/integrity/worker-database.ts"],
        },
      },
    ],
  },
});
