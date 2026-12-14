import { describe, expect, it } from "vitest";
import { cronRunCounts, cronRuns } from "@/db/schema";
import { upsertCronJobs } from "@/lib/data/cron-runs";
import { pgError, pgErrorCode, type Tx } from "./harness";

const FOREIGN_KEY_VIOLATION = "23503";
const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";

const at = new Date("2026-12-14T08:00:00Z");
const base = { jobKey: "daily-digest", startedAt: at, finishedAt: at, outcome: "succeeded" } as const;

async function run(tx: Tx, values: Partial<typeof cronRuns.$inferInsert> = {}) {
  await upsertCronJobs(tx);
  const [row] = await tx.insert(cronRuns).values({ ...base, ...values }).returning({ id: cronRuns.id });
  return row.id;
}

describe("cron run constraints", () => {
  it("accepts a run with counts, and a failed one with its error", async () => {
    expect(
      await pgError(async (tx) => {
        const runId = await run(tx);
        await tx.insert(cronRunCounts).values({ runId, metric: "sent", value: 0 });
        await run(tx, { outcome: "failed", error: "broke" });
      }),
    ).toBeUndefined();
  });

  it("rejects an unknown job", async () => {
    expect(await pgErrorCode((tx) => run(tx, { jobKey: "nope" }))).toBe(FOREIGN_KEY_VIOLATION);
  });

  it.each([
    ["a failed run without an error", { outcome: "failed" }],
    ["an error on a run that did not fail", { error: "broke" }],
    ["a finish before the start", { finishedAt: new Date(at.getTime() - 1) }],
  ] as const)("rejects %s", async (_, values) => {
    expect(await pgErrorCode((tx) => run(tx, values))).toBe(CHECK_VIOLATION);
  });

  it("rejects a negative count and a second value for one metric", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const runId = await run(tx);
        await tx.insert(cronRunCounts).values({ runId, metric: "sent", value: -1 });
      }),
    ).toBe(CHECK_VIOLATION);
    expect(
      await pgErrorCode(async (tx) => {
        const runId = await run(tx);
        const count = { runId, metric: "sent", value: 1 } as const;
        await tx.insert(cronRunCounts).values([count, count]);
      }),
    ).toBe(UNIQUE_VIOLATION);
  });
});
