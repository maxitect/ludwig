import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const runFavouriteDigest = vi.hoisted(() => vi.fn());
const runTrailReminders = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email/dispatch", () => ({ runFavouriteDigest }));
vi.mock("@/lib/email/trail-reminder", () => ({ runTrailReminders }));
vi.mock("@/lib/auth", () => ({ authBaseURL: "http://localhost:3000" }));
vi.mock("@/utils/cron-auth", () => ({
  isCronAuthorised: (request: Request) =>
    request.headers.get("authorization") === "Bearer ok",
}));

const { GET } = await import("./route");
const call = (authorization?: string) =>
  GET(
    new Request("http://localhost:3000/api/cron/favourite-digest", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  runFavouriteDigest.mockReset();
  runTrailReminders.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("favourite-digest cron route", () => {
  it("refuses a request without the bearer and runs nothing", async () => {
    expect((await call()).status).toBe(401);
    expect(runFavouriteDigest).not.toHaveBeenCalled();
    expect(runTrailReminders).not.toHaveBeenCalled();
  });

  it("still returns the digest summary when the trail reminder fails", async () => {
    runFavouriteDigest.mockResolvedValue({ eligible: 1, sent: 1, failed: 0 });
    runTrailReminders.mockRejectedValue(new Error("boom"));
    const response = await call("Bearer ok");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sent: 1,
      trailReminder: { error: "failed" },
    });
  });

  it("still runs the trail reminder when the digest fails", async () => {
    runFavouriteDigest.mockRejectedValue(new Error("boom"));
    runTrailReminders.mockResolvedValue({ sent: 2 });
    await expect(call("Bearer ok")).rejects.toThrow("boom");
    expect(runTrailReminders).toHaveBeenCalledTimes(1);
  });
});
