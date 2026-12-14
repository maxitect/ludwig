import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CRON_JOBS } from "@/config/cron";
import { db } from "@/db";
import { cronRuns } from "@/db/schema";

const jobs = vi.hoisted(() => ({
  runDailyDigest: vi.fn(),
  runStreakNudge: vi.fn(),
  runTrailReminders: vi.fn(),
  runTrailPosts: vi.fn(),
  runAnalyticsRetention: vi.fn(),
  runAccountRetention: vi.fn(),
  importWebAnalytics: vi.fn(),
  importSearchConsole: vi.fn(),
}));
vi.mock("@/lib/email/dispatch", () => jobs);
vi.mock("@/lib/email/trail-reminder", () => jobs);
vi.mock("@/lib/bluesky/trail-posts", () => jobs);
vi.mock("@/lib/data/analytics", () => jobs);
vi.mock("@/lib/data/account-retention", () => jobs);
vi.mock("@/lib/data/web-analytics", () => jobs);
vi.mock("@/lib/data/search-console", () => jobs);
vi.mock("@/app/sitemap", () => ({ default: async () => [] }));
const skippedOnPreview = vi.hoisted(() => vi.fn(() => false));
vi.mock("@/utils/cron-auth", () => ({
  isCronSkippedOnPreview: skippedOnPreview,
  isCronAuthorised: () => true,
}));

const { runCronJob, upsertCronJobs } = await import("./cron-runs");
const { reportJobError } = await import("@/lib/sentry/report");
const digestRoute = await import("@/app/api/cron/daily-digest/route");
const nudgeRoute = await import("@/app/api/cron/streak-nudge/route");

const request = new Request("http://localhost:3000/api/cron/daily-digest");

const recorded = async () => {
  const rows = await db.query.cronRuns.findMany({
    columns: { jobKey: true, outcome: true, error: true },
    with: { counts: { columns: { metric: true, value: true }, orderBy: { metric: "asc" } } },
  });
  return Object.fromEntries(rows.map(({ jobKey, ...row }) => [jobKey, row]));
};

beforeAll(() => upsertCronJobs());
beforeEach(async () => {
  await db.delete(cronRuns);
  vi.spyOn(console, "error").mockImplementation(() => {});
  skippedOnPreview.mockReturnValue(false);
  jobs.runDailyDigest.mockReset().mockResolvedValue({ eligible: 3, sent: 3, failed: 0 });
  jobs.runStreakNudge.mockReset().mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
  jobs.runTrailReminders.mockReset().mockResolvedValue({ eligible: 0, sent: 0, failed: 0, deleted: 0 });
  jobs.runTrailPosts.mockReset().mockResolvedValue({ dryRun: true, due: 1, posted: 0, skipped: 1, ownerEmail: "none", failed: 0 });
  jobs.runAnalyticsRetention.mockReset().mockResolvedValue({ visitorsDeleted: 2, recordsDeleted: 0 });
  jobs.runAccountRetention.mockReset().mockResolvedValue({ sessionsDeleted: 1 });
  jobs.importWebAnalytics.mockReset().mockResolvedValue({ skipped: "no token" });
  jobs.importSearchConsole.mockReset().mockResolvedValue({ skipped: "no key" });
});
afterAll(() => db.delete(cronRuns));

describe("cron run history", () => {
  it("records one row per job of both routes, with its outcome and counts", async () => {
    await digestRoute.GET(request);
    await nudgeRoute.GET(request);
    const rows = await recorded();
    expect(Object.keys(rows).sort()).toEqual(CRON_JOBS.map(({ key }) => key).sort());
    expect(await db.$count(cronRuns)).toBe(CRON_JOBS.length);
    expect(rows["daily-digest"]).toEqual({
      outcome: "succeeded",
      error: null,
      counts: [
        { metric: "eligible", value: 3 },
        { metric: "sent", value: 3 },
        { metric: "failed", value: 0 },
      ],
    });
    expect(rows["trail-posts-morning"].counts).toContainEqual({ metric: "skipped", value: 1 });
    expect(rows["web-analytics-import"]).toEqual({ outcome: "skipped", error: null, counts: [] });
  });

  it("records a throwing job as failed with its message and the others as succeeded", async () => {
    jobs.runAnalyticsRetention.mockRejectedValue(new Error("rollup broke"));
    const response = await digestRoute.GET(request);
    expect(response.status).toBe(200);
    const rows = await recorded();
    expect(rows["analytics-retention"]).toEqual({ outcome: "failed", error: "rollup broke", counts: [] });
    for (const key of ["daily-digest", "trail-reminder", "trail-posts-morning", "account-retention"]) {
      expect(rows[key].outcome, key).toBe("succeeded");
    }
  });

  it("records a failed digest and still runs and records the rest", async () => {
    jobs.runDailyDigest.mockRejectedValue(new Error("no database"));
    await expect(digestRoute.GET(request)).rejects.toThrow("no database");
    const rows = await recorded();
    expect(rows["daily-digest"]).toMatchObject({ outcome: "failed", error: "no database" });
    expect(rows["account-retention"].outcome).toBe("succeeded");
  });

  it("records a run whose job caught and reported an error as failed, with redacted text and its counts", async () => {
    jobs.runStreakNudge.mockImplementation(async () => {
      reportJobError("streak-nudge", new Error("Failed query: update x\nparams: someone@example.com,TOWER"));
      return { eligible: 2, sent: 1, failed: 1 };
    });
    await nudgeRoute.GET(request);
    const rows = await recorded();
    expect(rows["streak-nudge"]).toEqual({
      outcome: "failed",
      error: "Failed query: update x\nparams: [redacted]",
      counts: [
        { metric: "eligible", value: 2 },
        { metric: "sent", value: 1 },
        { metric: "failed", value: 1 },
      ],
    });
  });

  it("does not fail the job when the run cannot be written", async () => {
    const broken = {
      insert: db.insert.bind(db),
      transaction: async () => {
        throw new Error("runs table gone");
      },
    } as Parameters<typeof runCronJob>[2];
    await expect(runCronJob("daily-digest", async () => ({ sent: 1 }), broken)).resolves.toEqual({ sent: 1 });
    await expect(
      runCronJob("daily-digest", async () => Promise.reject(new Error("job")), broken),
    ).rejects.toThrow("job");
    expect(console.error).toHaveBeenCalledWith("[cron] run not recorded", "daily-digest", expect.any(Error));
  });

  it("writes nothing for a run skipped on a preview", async () => {
    skippedOnPreview.mockReturnValue(true);
    await digestRoute.GET(request);
    await nudgeRoute.GET(request);
    expect(await db.$count(cronRuns, eq(cronRuns.outcome, "succeeded"))).toBe(0);
    expect(await db.$count(cronRuns)).toBe(0);
  });
});
