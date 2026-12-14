import { describe, expect, it } from "vitest";
import { rolledBack } from "@/db/integrity/harness";
import {
  cronRuns,
  feedback,
  rateLimit,
  session,
  user,
  verification,
} from "@/db/schema";
import { runAccountRetention } from "./account-retention";
import { upsertCronJobs } from "./cron-runs";
import { upsertFeedbackReasons } from "./feedback";

const day = 86_400_000;

describe("runAccountRetention", () => {
  it("deletes expired sessions and tokens and day-old counters, and keeps the live ones and the events and trail counters", async () => {
    const result = await rolledBack(async (tx) => {
      const [owner] = await tx
        .insert(user)
        .values({ name: "R", email: "t266-retention@test.local" })
        .returning({ id: user.id });
      const at = (offset: number) => new Date(Date.now() + offset);
      await tx.insert(session).values([
        { userId: owner.id, token: "t266-old", expiresAt: at(-day), updatedAt: new Date(), ipAddress: "203.0.113.1" },
        { userId: owner.id, token: "t266-live", expiresAt: at(day), updatedAt: new Date() },
      ]);
      await tx.insert(verification).values([
        { identifier: "t266-old", value: "x", expiresAt: at(-1000) },
        { identifier: "t266-live", value: "x", expiresAt: at(day) },
      ]);
      await tx.insert(rateLimit).values([
        { key: "203.0.113.1|/sign-in/email", count: 1, lastRequest: Date.now() - 2 * day },
        { key: "203.0.113.2|/sign-in/email", count: 1, lastRequest: Date.now() - 1000 },
        { key: `account:export:${owner.id}`, count: 1, lastRequest: Date.now() - 2 * day },
        { key: "events:old", count: 1, lastRequest: Date.now() - 2 * day },
        { key: "trail-reminder:ip:abc", count: 1, lastRequest: Date.now() - 2 * day },
      ]);
      await tx.delete(cronRuns);
      await upsertCronJobs(tx);
      await tx.insert(cronRuns).values(
        [401, 399].map((days) => ({
          jobKey: "daily-digest",
          startedAt: at(-days * day),
          finishedAt: at(-days * day),
          outcome: "succeeded" as const,
        })),
      );
      await upsertFeedbackReasons(tx);
      const twoYearsAgo = new Date();
      twoYearsAgo.setUTCFullYear(twoYearsAgo.getUTCFullYear() - 2);
      await tx.insert(feedback).values(
        [
          { body: "t270-old", createdAt: new Date(twoYearsAgo.getTime() - day) },
          { body: "t270-live", createdAt: new Date(twoYearsAgo.getTime() + day) },
        ].map((row) => ({ ...row, reason: "idea" })),
      );
      const counts = await runAccountRetention(tx);
      return {
        counts,
        runs: await tx.$count(cronRuns),
        reports: (await tx.select({ body: feedback.body }).from(feedback)).map((r) => r.body).filter((b) => b.startsWith("t270-")),
        sessions: (await tx.select({ token: session.token }).from(session)).map((r) => r.token).filter((t) => t.startsWith("t266-")),
        tokens: (await tx.select({ id: verification.identifier }).from(verification)).map((r) => r.id).filter((t) => t.startsWith("t266-")),
        keys: (await tx.select({ key: rateLimit.key }).from(rateLimit)).map((r) => r.key).filter((k) => k === "203.0.113.1|/sign-in/email" || k === "203.0.113.2|/sign-in/email" || k === "events:old" || k === "trail-reminder:ip:abc" || k === `account:export:${owner.id}`).sort(),
      };
    });
    expect(result.counts.sessionsDeleted).toBeGreaterThanOrEqual(1);
    expect(result.counts.cronRunsDeleted).toBe(1);
    expect(result.runs).toBe(1);
    expect(result.sessions).toEqual(["t266-live"]);
    expect(result.tokens).toEqual(["t266-live"]);
    expect(result.counts.feedbackDeleted).toBeGreaterThanOrEqual(1);
    expect(result.reports).toEqual(["t270-live"]);
    expect(result.keys).toEqual(["203.0.113.2|/sign-in/email", "events:old", "trail-reminder:ip:abc"]);
  });
});
