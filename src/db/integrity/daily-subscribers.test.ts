import { eq, like } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { dailySubscribers, user, userSettings } from "@/db/schema";
import { createTestUser, deleteTestUsers, pgErrorCode } from "./harness";

vi.mock("server-only", () => ({}));
const { stopDailyEmail } = await import("@/lib/data/daily-subscribers");

const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";

afterEach(async () => {
  await db.delete(dailySubscribers).where(like(dailySubscribers.email, "zz-fold%"));
});
afterAll(deleteTestUsers);

const account = async (name: string, { verified = false } = {}) => {
  const id = await createTestUser(`zz-fold-${name}`);
  const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, id));
  if (verified) await db.update(user).set({ emailVerified: true }).where(eq(user.id, id));
  return { id, email };
};
const verify = (id: string) => db.update(user).set({ emailVerified: true }).where(eq(user.id, id));
const wantsDigest = async (userId: string) => {
  const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
  return row?.notifyDigest ?? false;
};
const rowsFor = (email: string) => db.select().from(dailySubscribers).where(eq(dailySubscribers.email, email));

describe("daily_subscribers", () => {
  it("rejects an upper-case address, a second row and a send before confirmation", async () => {
    expect(
      await pgErrorCode((tx) => tx.insert(dailySubscribers).values({ email: "ZZ-fold@e2e.test" })),
    ).toBe(CHECK_VIOLATION);
    await db.insert(dailySubscribers).values({ email: "zz-fold-dup@e2e.test" });
    expect(
      await pgErrorCode((tx) => tx.insert(dailySubscribers).values({ email: "zz-fold-dup@e2e.test" })),
    ).toBe(UNIQUE_VIOLATION);
    expect(
      await pgErrorCode((tx) =>
        tx.insert(dailySubscribers).values({ email: "zz-fold-skip@e2e.test", sentAt: new Date() }),
      ),
    ).toBe(CHECK_VIOLATION);
  });

  it("folds a confirmed address into the account that verifies it", async () => {
    const { id, email } = await account("confirmed");
    await db.insert(dailySubscribers).values({ email, confirmedAt: new Date() });
    expect(await rowsFor(email)).toHaveLength(1);
    await verify(id);
    expect(await wantsDigest(id)).toBe(true);
    expect(await rowsFor(email)).toHaveLength(0);
  });

  it("drops an unconfirmed address when the account verifies it, choosing nothing", async () => {
    const { id, email } = await account("pending");
    await db.insert(dailySubscribers).values({ email });
    await verify(id);
    expect(await wantsDigest(id)).toBe(false);
    expect(await rowsFor(email)).toHaveLength(0);
  });

  it("folds an address confirmed after its account was verified", async () => {
    const { id, email } = await account("late", { verified: true });
    const [row] = await db.insert(dailySubscribers).values({ email }).returning();
    await db.update(dailySubscribers).set({ confirmedAt: new Date() }).where(eq(dailySubscribers.id, row.id));
    expect(await wantsDigest(id)).toBe(true);
    expect(await rowsFor(email)).toHaveLength(0);
  });

  it("hands the account the row's id and last send, so an old email's link stops the digest and the day has one email", async () => {
    const sentAt = new Date("2026-11-10T08:00:00Z");
    const { id, email } = await account("origin");
    const [row] = await db.insert(dailySubscribers).values({ email, confirmedAt: sentAt, sentAt }).returning();
    await verify(id);
    const settings = () => db.query.userSettings.findFirst({ where: { userId: id } });
    expect(await settings()).toMatchObject({ notifyDigest: true, digestSentAt: sentAt, dailySubscriberId: row.id });
    await stopDailyEmail(row.id, "someone-else@e2e.test");
    expect((await settings())?.notifyDigest).toBe(true);
    await stopDailyEmail(row.id);
    expect((await settings())?.notifyDigest).toBe(false);
  });

  it("gives one row's id to one account only", async () => {
    const [first, second] = [await account("one"), await account("two")];
    const dailySubscriberId = crypto.randomUUID();
    await db.insert(userSettings).values({ userId: first.id, dailySubscriberId });
    expect(
      await pgErrorCode((tx) => tx.insert(userSettings).values({ userId: second.id, dailySubscriberId })),
    ).toBe(UNIQUE_VIOLATION);
  });

  it("leaves an unverified account's address subscribed", async () => {
    const { id, email } = await account("unverified");
    const [row] = await db.insert(dailySubscribers).values({ email }).returning();
    await db.update(dailySubscribers).set({ confirmedAt: new Date() }).where(eq(dailySubscribers.id, row.id));
    expect(await wantsDigest(id)).toBe(false);
    expect(await rowsFor(email)).toHaveLength(1);
  });
});
