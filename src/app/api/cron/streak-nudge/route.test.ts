import { beforeEach, describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/config/site";

vi.mock("server-only", () => ({}));
const runStreakNudge = vi.hoisted(() => vi.fn());
const runTrailPosts = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email/dispatch", () => ({ runStreakNudge }));
vi.mock("@/lib/bluesky/trail-posts", () => ({ runTrailPosts }));
vi.mock("@/lib/auth", () => ({ authBaseURL: "http://localhost:3000" }));
const skippedOnPreview = vi.hoisted(() => vi.fn(() => false));
const env = vi.hoisted(() => ({ VERCEL_ENV: undefined as string | undefined }));
vi.mock("@/env", () => ({ env }));
vi.mock("@/utils/cron-auth", () => ({
  isCronSkippedOnPreview: skippedOnPreview,
  isCronAuthorised: (request: Request) =>
    request.headers.get("authorization") === "Bearer ok",
}));

vi.mock("@/lib/data/cron-runs", () => ({
  runCronJob: (_: string, job: () => Promise<unknown>) => job(),
}));

const { GET } = await import("./route");
const call = (authorization?: string) =>
  GET(
    new Request("http://localhost:3000/api/cron/streak-nudge", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  skippedOnPreview.mockReturnValue(false);
  env.VERCEL_ENV = undefined;
  runStreakNudge.mockReset();
  runTrailPosts.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("streak-nudge cron route", () => {
  it("does nothing on a preview unless CRON_ON_PREVIEW is set", async () => {
    skippedOnPreview.mockReturnValue(true);
    const response = await call("Bearer ok");
    expect(await response.json()).toEqual({ skipped: "preview" });
    expect(runStreakNudge).not.toHaveBeenCalled();
    expect(runTrailPosts).not.toHaveBeenCalled();
  });

  it("builds links on the production origin on a preview", async () => {
    env.VERCEL_ENV = "preview";
    await call("Bearer ok");
    expect(runStreakNudge).toHaveBeenCalledWith(SITE_URL);
  });

  it("refuses a request without the bearer and runs nothing", async () => {
    expect((await call()).status).toBe(401);
    expect(runStreakNudge).not.toHaveBeenCalled();
    expect(runTrailPosts).not.toHaveBeenCalled();
  });

  it("returns the nudge summary and the evening posts", async () => {
    runStreakNudge.mockResolvedValue({ eligible: 2, sent: 2, failed: 0 });
    runTrailPosts.mockResolvedValue({ posted: 1 });
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      eligible: 2,
      sent: 2,
      failed: 0,
      trailPosts: { posted: 1 },
    });
    expect(runTrailPosts).toHaveBeenCalledWith("evening");
  });

  it("still returns the nudge summary when the trail posts throw", async () => {
    runStreakNudge.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runTrailPosts.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      trailPosts: { error: "failed" },
    });
  });

  it("starts the trail posts only after the nudge has finished", async () => {
    const order: string[] = [];
    runStreakNudge.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      order.push("nudge done");
      return { eligible: 0, sent: 0, failed: 0 };
    });
    runTrailPosts.mockImplementation(async () => {
      order.push("posts started");
      return {};
    });
    await call("Bearer ok");
    expect(order).toEqual(["nudge done", "posts started"]);
  });

  it("still runs the trail posts when the nudge fails", async () => {
    runStreakNudge.mockRejectedValue(new Error("boom"));
    runTrailPosts.mockResolvedValue({ posted: 0 });
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(runTrailPosts).toHaveBeenCalledTimes(1);
  });
});
