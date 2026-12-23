import { beforeEach, describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/config/site";

vi.mock("server-only", () => ({}));
const runDailyDigest = vi.hoisted(() => vi.fn());
const runTrailReminders = vi.hoisted(() => vi.fn());
const runDailySubscribers = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email/daily-subscribers", () => ({ runDailySubscribers }));
vi.mock("@/lib/email/dispatch", () => ({ runDailyDigest }));
vi.mock("@/lib/email/trail-reminder", () => ({ runTrailReminders }));
const runAnalyticsRetention = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/analytics", () => ({ runAnalyticsRetention }));
const runAccountRetention = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/account-retention", () => ({ runAccountRetention }));
const importWebAnalytics = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/web-analytics", () => ({ importWebAnalytics }));
const importSearchConsole = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/search-console", () => ({ importSearchConsole }));
vi.mock("@/app/sitemap", () => ({ default: async () => [{ url: "https://ludwigpuzzles.com/" }] }));
const runTrailPosts = vi.hoisted(() => vi.fn());
vi.mock("@/lib/bluesky/trail-posts", () => ({ runTrailPosts }));
vi.mock("@/lib/auth", () => ({ authBaseURL: "http://localhost:3000" }));
vi.mock("@/lib/data/cron-runs", () => ({
  runCronJob: (_: string, job: () => Promise<unknown>) => job(),
}));
const skippedOnPreview = vi.hoisted(() => vi.fn(() => false));
const env = vi.hoisted(() => ({ VERCEL_ENV: undefined as string | undefined }));
vi.mock("@/env", () => ({ env }));
vi.mock("@/utils/cron-auth", () => ({
  isCronSkippedOnPreview: skippedOnPreview,
  isCronAuthorised: (request: Request) =>
    request.headers.get("authorization") === "Bearer ok",
}));

const { GET } = await import("./route");
const call = (authorization?: string) =>
  GET(
    new Request("http://localhost:3000/api/cron/daily-digest", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  skippedOnPreview.mockReturnValue(false);
  env.VERCEL_ENV = undefined;
  runDailyDigest.mockReset();
  runTrailReminders.mockReset();
  runDailySubscribers.mockReset();
  runTrailPosts.mockReset();
  runAnalyticsRetention.mockReset();
  runAccountRetention.mockReset();
  importWebAnalytics.mockReset();
  importSearchConsole.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("daily-digest cron route", () => {
  it("does nothing on a preview unless CRON_ON_PREVIEW is set", async () => {
    skippedOnPreview.mockReturnValue(true);
    const response = await call("Bearer ok");
    expect(await response.json()).toEqual({ skipped: "preview" });
    expect(runDailyDigest).not.toHaveBeenCalled();
    expect(runTrailReminders).not.toHaveBeenCalled();
    expect(runTrailPosts).not.toHaveBeenCalled();
  });

  it("builds links on the production origin on a preview", async () => {
    env.VERCEL_ENV = "preview";
    await call("Bearer ok");
    expect(runDailyDigest).toHaveBeenCalledWith(SITE_URL);
    expect(runTrailReminders).toHaveBeenCalledWith(SITE_URL);
    expect(runDailySubscribers).toHaveBeenCalledWith(SITE_URL);
  });

  it("refuses a request without the bearer and runs nothing", async () => {
    expect((await call()).status).toBe(401);
    expect(runDailyDigest).not.toHaveBeenCalled();
    expect(runTrailReminders).not.toHaveBeenCalled();
    expect(runTrailPosts).not.toHaveBeenCalled();
  });

  it("still returns the digest summary when the trail reminder fails", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runTrailReminders.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      trailReminder: { error: "failed" },
    });
  });

  it("starts the trail reminder only after the digest has finished", async () => {
    const order: string[] = [];
    runDailyDigest.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      order.push("digest done");
      return { eligible: 0, sent: 0, failed: 0 };
    });
    runTrailReminders.mockImplementation(async () => {
      order.push("trail started");
      return { eligible: 0, sent: 0, failed: 0, deleted: 0 };
    });
    await call("Bearer ok");
    expect(order).toEqual(["digest done", "trail started"]);
  });

  it("still runs the trail reminder when the digest fails", async () => {
    runDailyDigest.mockRejectedValue(new Error("boom"));
    runTrailReminders.mockResolvedValue({ sent: 2 });
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(runTrailReminders).toHaveBeenCalledTimes(1);
  });

  it("still returns the digest summary when the trail posts throw, after the morning run", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runTrailReminders.mockResolvedValue({ sent: 0 });
    runTrailPosts.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      trailReminder: { sent: 0 },
      trailPosts: { error: "failed" },
    });
    expect(runTrailPosts).toHaveBeenCalledWith("morning");
  });

  it("still runs the trail posts when the digest and the reminder fail", async () => {
    runDailyDigest.mockRejectedValue(new Error("boom"));
    runTrailReminders.mockRejectedValue(new Error("boom"));
    runTrailPosts.mockResolvedValue({ posted: 1 });
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(runTrailPosts).toHaveBeenCalledTimes(1);
  });

  it("reports the morning email without an account, and a failed one blocks nothing", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runDailySubscribers.mockResolvedValue({ sent: 2 });
    expect(await (await call("Bearer ok")).json()).toMatchObject({ sent: 1, dailyEmail: { sent: 2 } });
    runDailySubscribers.mockRejectedValue(new Error("boom"));
    expect(await (await call("Bearer ok")).json()).toMatchObject({ sent: 1, dailyEmail: { error: "failed" } });
    expect(runTrailReminders).toHaveBeenCalledTimes(2);
  });

  it("runs the analytics retention and reports it", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 0, sent: 0, failed: 0 });
    runAnalyticsRetention.mockResolvedValue({ visitorsDeleted: 2 });
    const response = await call("Bearer ok");
    expect(await response.json()).toMatchObject({
      analytics: { visitorsDeleted: 2 },
    });
  });

  it("still returns the digest summary when the analytics retention throws", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runAnalyticsRetention.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      analytics: { error: "failed" },
    });
    expect(console.error).toHaveBeenCalledWith(
      "[analytics] retention failed",
      expect.any(Error),
    );
  });

  it("still runs the analytics retention when the digest fails", async () => {
    runDailyDigest.mockRejectedValue(new Error("boom"));
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(runAnalyticsRetention).toHaveBeenCalledTimes(1);
  });

  it("reports the Web Analytics import, and a failed one blocks nothing", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    importWebAnalytics.mockResolvedValue({ imported: 1 });
    expect(await (await call("Bearer ok")).json()).toMatchObject({
      sent: 1,
      webAnalytics: { imported: 1 },
    });
    importWebAnalytics.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      webAnalytics: { error: "failed" },
    });
    expect(console.error).toHaveBeenCalledWith(
      "[web-analytics] import failed",
      expect.any(Error),
    );
  });

  it("still runs the Web Analytics import when the digest fails", async () => {
    runDailyDigest.mockRejectedValue(new Error("boom"));
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(importWebAnalytics).toHaveBeenCalledTimes(1);
  });

  it("runs the Search Console import with the sitemap's paths, and a failed one blocks nothing", async () => {
    runDailyDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    importSearchConsole.mockImplementation(async ({ sitemapPaths }) => ({ paths: await sitemapPaths() }));
    expect(await (await call("Bearer ok")).json()).toMatchObject({
      sent: 1,
      searchConsole: { paths: ["/"] },
    });
    importSearchConsole.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ sent: 1, searchConsole: { error: "failed" } });
  });

  it("does not import on a preview", async () => {
    skippedOnPreview.mockReturnValue(true);
    await call("Bearer ok");
    expect(importSearchConsole).not.toHaveBeenCalled();
  });
});
