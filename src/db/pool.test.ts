import { createServer, type AddressInfo, type Socket } from "node:net";
import { sql } from "drizzle-orm";
import { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import { env } from "@/env";
import { causedByOutage } from "@/utils/outage";
import { BoundedClient, CONNECT_TIMEOUT_MS } from "./bounded-client";
import { db } from ".";

const pool = db.$client;
const pidQuery = sql`select pg_backend_pid() as pid`;

const terminate = async (pid: number) => {
  const admin = new Client({ connectionString: env.DATABASE_URL });
  await admin.connect();
  await admin.query("select pg_terminate_backend($1)", [pid]);
  await admin.end();
};

const removed = () => new Promise((done) => pool.once("remove", done));

describe("the connection pool", () => {
  it("drops an idle connection the server closes, and the next query takes a fresh one", async () => {
    const backend = async () => (await db.execute<{ pid: number }>(pidQuery)).rows[0].pid;
    const first = await backend();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dropped = removed();
    await terminate(first);
    await dropped;
    expect(await backend()).not.toBe(first);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("idle connection was dropped"));
    warn.mockRestore();
  });

  it("rejects a transaction whose connection is closed between two statements, and drops the connection", async () => {
    let lost = 0;
    const closed = new Promise((done) => pool.once("acquire", (client) => client.once("end", () => done(null))));
    const work = db.transaction(async (tx) => {
      lost = (await tx.execute<{ pid: number }>(pidQuery)).rows[0].pid;
      await terminate(lost);
      await closed;
      await tx.execute(sql`select 1`);
    });
    await expect(work).rejects.toThrow();
    expect(pool.totalCount).toBe(pool.idleCount);
    expect((await db.execute<{ pid: number }>(pidQuery)).rows[0].pid).not.toBe(lost);
  });

  /** Drizzle does not release a client whose `begin` fails, so each would keep one of the pool's places for good. */
  it("frees the place of a connection lost as its transaction begins", async () => {
    for (let i = 0; i <= pool.options.max; i++) {
      pool.once("acquire", (client) => {
        (client as unknown as Client & { connection: { stream: { destroy(): void } } }).connection.stream.destroy();
      });
      await expect(db.transaction(async () => {})).rejects.toThrow();
    }
    expect(pool.totalCount).toBe(0);
    expect((await db.execute<{ pid: number }>(pidQuery)).rows).toHaveLength(1);
  });

  it("gives up on a server that accepts a connection and never answers, without bounding the queue", async () => {
    expect(pool.options.Client).toBe(BoundedClient);
    expect(pool.options.connectionTimeoutMillis).toBeFalsy();
    const held: Socket[] = [];
    const silent = createServer((socket) => held.push(socket));
    await new Promise<void>((done) => silent.listen(0, "127.0.0.1", done));
    const { port } = silent.address() as AddressInfo;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const failed = new BoundedClient({ host: "127.0.0.1", port }).connect().catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS);
      expect(causedByOutage(await failed)).toBe(true);
    } finally {
      vi.useRealTimers();
      held.forEach((socket) => socket.destroy());
      silent.close();
    }
  });
});
