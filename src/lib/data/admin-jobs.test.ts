import { describe, expect, it, vi } from "vitest";
import { rolledBack } from "@/db/integrity/harness";
import { cronRunCounts, cronRuns } from "@/db/schema";
import { upsertCronJobs } from "./cron-runs";

vi.mock("@/lib/data/user", () => ({ requireAdmin: async () => {} }));
const { getAdminJobRuns, getAdminJobStatus } = await import("./admin-jobs");

const now = new Date("2026-12-14T12:00:00Z");
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000);

describe("admin jobs reads", () => {
  it("gives each job's latest run, flags a job past 26 hours or never run, and keeps history to the range", async () => {
    const { status, week, all } = await rolledBack(async (tx) => {
      await tx.delete(cronRuns);
      await upsertCronJobs(tx);
      const run = async (jobKey: string, hours: number) => {
        const at = hoursAgo(hours);
        const [{ id }] = await tx
          .insert(cronRuns)
          .values({ jobKey, startedAt: at, finishedAt: at, outcome: "succeeded" })
          .returning({ id: cronRuns.id });
        return id;
      };
      await run("daily-digest", 30);
      const latest = await run("daily-digest", 4);
      await tx.insert(cronRunCounts).values({ runId: latest, metric: "sent", value: 5 });
      await run("streak-nudge", 27);
      await run("trail-reminder", 25);
      await run("account-retention", 24 * 40);
      return {
        status: await getAdminJobStatus(now, tx),
        week: await getAdminJobRuns("7", now, tx),
        all: await getAdminJobRuns("all", now, tx),
      };
    });
    const job = (key: string) => status.find((entry) => entry.key === key)!;
    expect(job("daily-digest")).toMatchObject({
      overdue: false,
      latest: { startedAt: hoursAgo(4), counts: [{ metric: "sent", value: 5 }] },
    });
    expect(job("trail-reminder").overdue).toBe(false);
    expect(job("streak-nudge").overdue).toBe(true);
    expect(job("web-analytics-import")).toMatchObject({ overdue: true, latest: undefined });
    expect(week.map(({ jobKey }) => jobKey)).toEqual([
      "daily-digest",
      "trail-reminder",
      "streak-nudge",
      "daily-digest",
    ]);
    expect(all).toHaveLength(5);
  });
});
