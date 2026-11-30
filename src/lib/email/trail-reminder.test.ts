import { eq, like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { rateLimit, trailReminders } from "@/db/schema";
import { londonMidnight } from "@/utils/london-time";

vi.mock("server-only", () => ({}));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: unknown) => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));

const { runTrailReminders } = await import("@/lib/email/trail-reminder");

const AIR = "2026-12-25";
const baseUrl = "http://localhost:3000";
const DAY = 86_400_000;
const address = (name: string) => `zz-trail-${name}@e2e.test`;
const at = (date: string, hours = 9) =>
  new Date(londonMidnight(date).getTime() + hours * 3_600_000);

async function add(
  name: string,
  values: Partial<typeof trailReminders.$inferInsert> = {},
) {
  const [row] = await db
    .insert(trailReminders)
    .values({ email: address(name), createdAt: at("2026-12-18"), ...values })
    .returning();
  return row;
}

const find = (name: string) =>
  db.query.trailReminders.findFirst({ where: { email: address(name) } });

beforeEach(async () => {
  sendEmail.mockClear();
  sendEmail.mockImplementation(async () => {});
  await db.delete(trailReminders);
});
afterEach(async () => {
  await db.delete(trailReminders);
});

describe("runTrailReminders", () => {
  it("sends nothing before step 1's release date", async () => {
    await add("early", { confirmedAt: new Date() });
    const summary = await runTrailReminders(baseUrl, at("2026-12-18"), AIR);
    expect(sendEmail).not.toHaveBeenCalled();
    expect(summary.sent).toBe(0);
    expect((await find("early"))?.remindedAt).toBeNull();
  });

  it("sends once to confirmed addresses on the date, never to pending ones", async () => {
    await add("confirmed", { confirmedAt: new Date() });
    await add("pending");
    const now = at("2026-12-19");
    const first = await runTrailReminders(baseUrl, now, AIR);
    expect(first).toMatchObject({ eligible: 1, sent: 1, failed: 0 });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0]?.[0]).toMatchObject({
      to: address("confirmed"),
    });
    expect((await find("confirmed"))?.remindedAt).toEqual(now);
    expect((await find("pending"))?.remindedAt).toBeNull();

    const second = await runTrailReminders(baseUrl, at("2026-12-20"), AIR);
    expect(second.sent).toBe(0);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it("leaves a failed send unrecorded and retries it on the next run", async () => {
    await add("flaky", { confirmedAt: new Date() });
    sendEmail.mockRejectedValueOnce(new Error("down"));
    const first = await runTrailReminders(baseUrl, at("2026-12-19"), AIR);
    expect(first).toMatchObject({ sent: 0, failed: 1 });
    expect((await find("flaky"))?.remindedAt).toBeNull();
    const second = await runTrailReminders(baseUrl, at("2026-12-20"), AIR);
    expect(second.sent).toBe(1);
    expect((await find("flaky"))?.remindedAt).not.toBeNull();
  });

  it("emails nobody again when the air date moves after the reminder has gone", async () => {
    await add("done", { confirmedAt: new Date(), remindedAt: new Date() });
    await runTrailReminders(baseUrl, at("2026-12-27"), "2026-12-31");
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("deletes every row 14 days after the air date", async () => {
    await add("a", { confirmedAt: new Date(), remindedAt: new Date() });
    await add("b", { createdAt: at("2027-01-06") });
    const day13 = await runTrailReminders(baseUrl, at("2027-01-07"), AIR);
    expect(day13.deleted).toBe(0);
    const day14 = await runTrailReminders(baseUrl, at("2027-01-08"), AIR);
    expect(day14.deleted).toBe(2);
    expect(await db.select().from(trailReminders)).toEqual([]);
  });

  it("deletes the form's limiter rows with the addresses, and no other limiter row", async () => {
    const keys = [
      "trail-reminder:address:zz",
      "trail-reminder:ip:zz",
      "zz|/sign-in/email",
    ];
    await db.delete(rateLimit).where(like(rateLimit.key, "%zz%"));
    await db
      .insert(rateLimit)
      .values(keys.map((key) => ({ key, count: 1, lastRequest: 1 })));
    await runTrailReminders(baseUrl, at("2027-01-07"), AIR);
    expect(
      await db.select().from(rateLimit).where(like(rateLimit.key, "%zz%")),
    ).toHaveLength(3);
    await runTrailReminders(baseUrl, at("2027-01-08"), AIR);
    const left = await db
      .select()
      .from(rateLimit)
      .where(like(rateLimit.key, "%zz%"));
    expect(left.map((row) => row.key)).toEqual(["zz|/sign-in/email"]);
    await db.delete(rateLimit).where(like(rateLimit.key, "%zz%"));
  });

  it("deletes a pending row older than 7 days and keeps a newer one", async () => {
    const now = at("2026-12-10");
    await add("old", { createdAt: new Date(now.getTime() - 8 * DAY) });
    await add("new", { createdAt: new Date(now.getTime() - 6 * DAY) });
    await add("oldconfirmed", {
      createdAt: new Date(now.getTime() - 9 * DAY),
      confirmedAt: new Date(now.getTime() - 9 * DAY),
    });
    const summary = await runTrailReminders(baseUrl, now, AIR);
    expect(summary.deleted).toBe(1);
    expect(await find("old")).toBeUndefined();
    expect(await find("new")).toBeDefined();
    expect(await find("oldconfirmed")).toBeDefined();
    expect(
      await db
        .select()
        .from(trailReminders)
        .where(eq(trailReminders.email, address("new"))),
    ).toHaveLength(1);
  });
});
