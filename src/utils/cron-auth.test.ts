import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const env = vi.hoisted(() => ({
  VERCEL_ENV: undefined as string | undefined,
  CRON_ON_PREVIEW: undefined as string | undefined,
}));
vi.mock("@/env", () => ({ env }));

const { isCronSkippedOnPreview } = await import("./cron-auth");

beforeEach(() => {
  env.VERCEL_ENV = undefined;
  env.CRON_ON_PREVIEW = undefined;
});

describe("isCronSkippedOnPreview", () => {
  it.each([undefined, "0", "true"])(
    "skips on a preview when CRON_ON_PREVIEW is %s",
    (flag) => {
      env.VERCEL_ENV = "preview";
      env.CRON_ON_PREVIEW = flag;
      expect(isCronSkippedOnPreview()).toBe(true);
    },
  );

  it("runs on a preview when CRON_ON_PREVIEW is 1", () => {
    env.VERCEL_ENV = "preview";
    env.CRON_ON_PREVIEW = "1";
    expect(isCronSkippedOnPreview()).toBe(false);
  });

  it.each(["production", "development", undefined])("runs on %s", (vercelEnv) => {
    env.VERCEL_ENV = vercelEnv;
    expect(isCronSkippedOnPreview()).toBe(false);
  });
});
