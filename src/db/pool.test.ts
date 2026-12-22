import { sql } from "drizzle-orm";
import { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import { env } from "@/env";
import { db } from ".";

describe("the connection pool", () => {
  it("drops an idle connection the server closes, and the next query takes a fresh one", async () => {
    const backend = async () => (await db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)).rows[0].pid;
    const first = await backend();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dropped = new Promise((done) => db.$client.once("remove", done));
    const admin = new Client({ connectionString: env.DATABASE_URL });
    await admin.connect();
    await admin.query("select pg_terminate_backend($1)", [first]);
    await admin.end();
    await dropped;
    expect(await backend()).not.toBe(first);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("idle connection was dropped"));
    warn.mockRestore();
  });
});
