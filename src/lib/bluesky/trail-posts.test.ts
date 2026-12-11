import { beforeEach, describe, expect, it, vi } from "vitest";
import { stepReleaseDate } from "@/config/trail";
import { TRAIL_POST_CARD } from "@/config/trail-posts";
import type { BlueskyClient } from "@/lib/bluesky/client";
import type { sendEmail as sendEmailType } from "@/lib/email/send";

vi.mock("server-only", () => ({}));
const env = vi.hoisted(() => ({
  VERCEL_ENV: "production" as string | undefined,
  TRAIL_POSTS_DRY_RUN: undefined as string | undefined,
  BLUESKY_HANDLE: "account.example" as string | undefined,
  BLUESKY_APP_PASSWORD: "app-password" as string | undefined,
}));
vi.mock("@/env", () => ({ env }));
const client = vi.hoisted(() => ({
  recentPosts: vi.fn(),
  post: vi.fn<BlueskyClient["post"]>(async () => {}),
}));
const blueskyClient = vi.hoisted(() => vi.fn(async () => client));
vi.mock("@/lib/bluesky/client", () => ({ blueskyClient }));
const getTrailSteps = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/trail", () => ({ getTrailSteps }));
const sendEmail = vi.hoisted(() => vi.fn<typeof sendEmailType>(async () => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));

const { runTrailPosts } = await import("./trail-posts");

const AIR = "2026-12-26";
const morning = (date: string) => new Date(`${date}T08:00:00Z`);
const evening = (date: string) => new Date(`${date}T17:00:00Z`);
const TITLES = [
  "The Guest Register",
  "The Note Under the Door",
  "Room 12 in 3D",
  "The Hall Clock",
  "The Lounge Game",
  "The Night Rota",
  "The Accusation",
];
const releasedThrough = (last: number) =>
  TITLES.map((title, index) => ({
    title,
    position: index + 1,
    opens: stepReleaseDate(index + 1, AIR),
    released: index + 1 <= last,
  }));

/** The account's feed after posting: what `client.post` has made so far. */
const posted = () =>
  client.post.mock.calls.map(([text]) => ({ text, link: TRAIL_POST_CARD.uri }));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(env, {
    VERCEL_ENV: "production",
    TRAIL_POSTS_DRY_RUN: undefined,
    BLUESKY_HANDLE: "account.example",
    BLUESKY_APP_PASSWORD: "app-password",
  });
  client.recentPosts.mockImplementation(async () => posted());
  getTrailSteps.mockResolvedValue(releasedThrough(7));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("runTrailPosts", () => {
  it("posts step 1 with its title, card and tagged link, and emails the owner", async () => {
    getTrailSteps.mockResolvedValue(releasedThrough(1));
    const summary = await runTrailPosts("morning", morning("2026-12-20"), AIR);
    expect(client.post).toHaveBeenCalledTimes(1);
    const [text, card] = client.post.mock.calls[0];
    expect(text).toMatch(/^Clue 1 of 7 in The Snowed-In Case is open: The Guest Register\./);
    expect(text).toContain("unofficial fan site");
    expect(card).toMatchObject({ uri: TRAIL_POST_CARD.uri, image: expect.any(Uint8Array) });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0]).toMatchObject({
      idempotencyKey: "trail-owner/2026-12-20",
    });
    expect(summary).toMatchObject({ dryRun: false, due: 1, posted: 1, ownerEmail: "sent" });
  });

  it("posts nothing new on a second run when the account already has the step's post", async () => {
    await runTrailPosts("morning", morning("2026-12-20"), AIR);
    const second = await runTrailPosts("evening", evening("2026-12-20"), AIR);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(second).toMatchObject({ due: 1, posted: 0, skipped: 1 });
    const keys = sendEmail.mock.calls.map(([email]) => email.idempotencyKey);
    expect(keys).toEqual(["trail-owner/2026-12-20", "trail-owner/2026-12-20"]);
  });

  it("skips a post the account already has from an earlier run (mocked feed)", async () => {
    client.recentPosts.mockResolvedValue([
      {
        text: "Clue 3 of 7 in The Snowed-In Case is open: Room 12 in 3D.",
        link: TRAIL_POST_CARD.uri,
      },
    ]);
    const summary = await runTrailPosts("morning", morning("2026-12-22"), AIR);
    expect(client.post).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ posted: 0, skipped: 1, ownerEmail: "none" });
  });

  it("does not count a post with another link as already posted", async () => {
    client.recentPosts.mockResolvedValue([
      { text: "Clue 3 of 7 by hand", link: "https://example.com/" },
    ]);
    await runTrailPosts("morning", morning("2026-12-22"), AIR);
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it("posts the step and the evening post on the air date's evening run", async () => {
    await runTrailPosts("morning", morning(AIR), AIR);
    await runTrailPosts("evening", evening(AIR), AIR);
    expect(client.post.mock.calls.map(([text]) => text.slice(0, 25))).toEqual([
      "Clue 7 of 7 in The Snowed",
      "Tonight at 9pm on BBC One",
    ]);
  });

  it.each([
    ["is not published", null],
    ["opens on a later date", "2026-12-21"],
  ])("never names a step that %s", async (_, opens) => {
    getTrailSteps.mockResolvedValue(
      releasedThrough(0).map((step) => ({ ...step, opens })),
    );
    const summary = await runTrailPosts("morning", morning("2026-12-20"), AIR);
    expect(client.post).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ posted: 0, skipped: 1 });
  });

  it("posts a step that opened today even when the cached steps still say unreleased", async () => {
    getTrailSteps.mockResolvedValue(releasedThrough(0));
    const summary = await runTrailPosts("morning", morning("2026-12-20"), AIR);
    expect(summary).toMatchObject({ posted: 1, skipped: 0 });
  });

  it("does nothing before step 1 or after the air date", async () => {
    for (const now of [morning("2026-12-19"), evening("2026-12-27")]) {
      expect(await runTrailPosts("evening", now, AIR)).toMatchObject({ due: 0 });
    }
    expect(blueskyClient).not.toHaveBeenCalled();
    expect(getTrailSteps).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it.each([
    ["a preview", { VERCEL_ENV: "preview" }],
    ["production with TRAIL_POSTS_DRY_RUN=1", { TRAIL_POSTS_DRY_RUN: "1" }],
  ])("only logs on %s", async (_, overrides) => {
    Object.assign(env, overrides);
    const summary = await runTrailPosts("morning", morning("2026-12-20"), AIR);
    expect(blueskyClient).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ dryRun: true, ownerEmail: "logged" });
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("dry run: would post"),
    );
  });

  it("still emails the owner when posting fails, and still posts when the email fails", async () => {
    blueskyClient.mockRejectedValueOnce(new Error("login failed"));
    const first = await runTrailPosts("morning", morning("2026-12-20"), AIR);
    expect(first).toMatchObject({ failed: 1, ownerEmail: "sent" });
    sendEmail.mockRejectedValueOnce(new Error("resend down"));
    const second = await runTrailPosts("evening", evening("2026-12-20"), AIR);
    expect(second).toMatchObject({ posted: 1, ownerEmail: "failed" });
  });
});
