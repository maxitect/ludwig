import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { rolledBack } from "@/db/integrity/harness";
import { admins, dailySubscribers, events, feedback, trailReminders, user, visitors } from "@/db/schema";
import { upsertEventKinds } from "@/lib/data/analytics";
import { upsertFeedbackReasons } from "@/lib/data/feedback";
import { PRODUCTION_BRANCH_ID, scrubAccounts, scrubGuard } from "./scrub-preview";

describe("scrubGuard", () => {
  it.each([
    ["production", undefined],
    ["production", "br-anything"],
    ["development", null],
  ])("skips quietly on %s", (vercelEnv, branchId) => {
    expect(scrubGuard({ vercelEnv, branchId: branchId ?? null })).toMatchObject({
      run: false,
      fail: false,
    });
  });

  it("skips when VERCEL_ENV is unset, even on the production branch", () => {
    expect(
      scrubGuard({ vercelEnv: undefined, branchId: PRODUCTION_BRANCH_ID }),
    ).toMatchObject({ run: false, fail: false });
  });

  it("fails a preview build on production main or on a database that is not a branch", () => {
    expect(
      scrubGuard({ vercelEnv: "preview", branchId: PRODUCTION_BRANCH_ID }),
    ).toMatchObject({ run: false, fail: true });
    expect(scrubGuard({ vercelEnv: "preview", branchId: null })).toMatchObject({
      run: false,
      fail: true,
    });
  });

  it("runs on a preview branch", () => {
    expect(
      scrubGuard({ vercelEnv: "preview", branchId: "br-still-bonus-zayccdxs" }),
    ).toEqual({ run: true });
  });
});

afterAll(() => db.delete(user).where(sql`${user.email} like 't266scrub-%'`));

describe("scrubAccounts", () => {
  it("keeps the owner and test accounts, and removes every other account and the rows no account owns", async () => {
    const result = await rolledBack(async (tx) => {
      const [owner, tester, player] = await tx
        .insert(user)
        .values([
          { name: "Owner", email: "t266scrub-owner@example.com", emailVerified: true },
          { name: "Tester", email: "t266scrub-t@e2e.test", emailVerified: true },
          { name: "Player", email: "t266scrub-p@example.com", emailVerified: true },
        ])
        .returning({ id: user.id });
      await tx.insert(admins).values({ userId: owner.id });
      await tx.insert(trailReminders).values({ email: "t266scrub-p@example.com" });
      await tx.insert(dailySubscribers).values({ email: "t266scrub-p@example.com", confirmedAt: new Date() });
      const visitorId = crypto.randomUUID();
      await tx.insert(visitors).values({ id: visitorId });
      await upsertEventKinds(tx);
      await tx.insert(events).values({
        kindKey: "page_step", visitorId, path: "/about", signedIn: false, deviceType: "desktop",
      });
      await upsertFeedbackReasons(tx);
      await tx.insert(feedback).values(
        [
          { userId: null, body: "t266scrub-anonymous" },
          { userId: player.id, body: "t266scrub-player" },
          { userId: tester.id, body: "t266scrub-tester" },
        ].map((row) => ({ ...row, reason: "idea" })),
      );
      await scrubAccounts(tx);
      return {
        users: (await tx.select({ email: user.email }).from(user).where(sql`${user.email} like 't266scrub-%'`)).map((row) => row.email).sort(),
        reminders: await tx.select().from(trailReminders),
        morning: await tx.select().from(dailySubscribers),
        reports: (await tx.select({ body: feedback.body }).from(feedback)).map((row) => row.body).filter((body) => body.startsWith("t266scrub-")),
        visitors: await tx.select().from(visitors),
        steps: await tx.select().from(events).where(eq(events.kindKey, "page_step")),
        playerGone: (await tx.select().from(user).where(eq(user.id, player.id))).length === 0,
        testerKept: (await tx.select().from(user).where(eq(user.id, tester.id))).length === 1,
      };
    });
    expect(result.users).toEqual(["t266scrub-owner@example.com", "t266scrub-t@e2e.test"]);
    expect(result.playerGone).toBe(true);
    expect(result.testerKept).toBe(true);
    expect(result.reminders).toEqual([]);
    expect(result.morning).toEqual([]);
    expect(result.reports).toEqual(["t266scrub-tester"]);
    expect(result.visitors).toEqual([]);
    expect(result.steps).toEqual([]);
  });
});
