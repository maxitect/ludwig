import { render } from "react-email";
import { describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/config/site";
import { emailOrigin } from "./origin";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({
  env: { BETTER_AUTH_SECRET: "x".repeat(32) },
}));

const { unsubscribeUrl } = await import("./unsubscribe");
const { trailConfirmUrl } = await import("./trail-confirm");
const { dailyDigest } = await import("./templates/daily-digest");
const { streakNudge } = await import("./templates/streak-nudge");
const { trailReminder } = await import("./templates/trail-reminder");
const { existingSignUp } = await import("./templates/existing-sign-up");
const { trailOwner } = await import("./templates/trail-owner");
const { handPostedCopy } = await import("@/config/trail-posts");
const { trailReminderConfirm } = await import(
  "./templates/trail-reminder-confirm"
);

const previewOrigin = "https://ludwig-git-feature-abc.vercel.app";

describe("emailOrigin", () => {
  it("replaces a preview origin with the production one", () => {
    expect(emailOrigin(previewOrigin, "preview")).toBe(SITE_URL);
  });

  it.each(["production", undefined])("keeps the origin for %s", (env) => {
    expect(emailOrigin("http://localhost:3000", env)).toBe(
      "http://localhost:3000",
    );
  });
});

describe("links in notification emails built on a preview", () => {
  const base = emailOrigin(previewOrigin, "preview");
  const emails = [
    dailyDigest({
      name: "Ann",
      dailies: [
        { title: "Cold Case", typeName: "Troix", url: `${base}/puzzles/troix/a`, done: false },
      ],
      picks: [
        { title: "Open Case", typeName: "Troix", url: `${base}/puzzles/troix/b`, reason: "Popular start" },
      ],
      milestoneDays: 7,
      url: `${base}/puzzles`,
      unsubscribeUrl: unsubscribeUrl(base, "user-1", "digest"),
    }),
    streakNudge({
      name: "Ann",
      streak: 3,
      url: `${base}/puzzles/troix/a`,
      unsubscribeUrl: unsubscribeUrl(base, "user-1", "streak"),
    }),
    trailReminder({
      url: `${base}/snowed-in`,
      unsubscribeUrl: unsubscribeUrl(base, "row-1", "trail"),
    }),
    trailReminderConfirm({
      url: trailConfirmUrl(base, "row-1"),
      unsubscribeUrl: unsubscribeUrl(base, "row-1", "trail"),
    }),
  ];

  it.each([
    ["existing sign-up", existingSignUp({ name: "Ann" })],
    [
      "trail owner",
      trailOwner({ occasion: "opening", communities: handPostedCopy("opening") }),
    ],
  ])("the %s email names no other origin", async (_, email) => {
    const html = await render(email.react);
    const links = [...html.matchAll(/https?:\/\/[^\s"<]+/g)].map((m) => m[0]);
    for (const link of links.filter((url) => !url.includes("w3.org"))) {
      expect(new URL(link).origin).toBe(SITE_URL);
    }
  });

  it.each(emails.map((email, index) => [index, email] as const))(
    "email %s links only to the production origin",
    async (_, email) => {
      const html = await render(email.react);
      const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(new URL(href.replaceAll("&amp;", "&")).origin).toBe(SITE_URL);
      }
    },
  );
});
