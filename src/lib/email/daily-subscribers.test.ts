import { like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { DAILY_EMAIL_MAX_SENDS } from "@/config/daily-email";
import { dailySubscribers, user } from "@/db/schema";
import { londonMidnight } from "@/utils/london-time";

vi.mock("server-only", () => ({}));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: unknown) => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));
const getDailies = vi.hoisted(() =>
  vi.fn(async (_date: string) => [{ id: "1", typeKey: "caesar", slug: "d", title: "T", typeName: "Caesar shift" }]),
);
vi.mock("@/lib/data/notifications", () => ({ getDailies }));

const reportJobError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sentry/report", () => ({ reportJobError }));

const { runDailySubscribers } = await import("./daily-subscribers");

const baseUrl = "http://localhost:3000";
const address = (name: string) => `zz-morning-run-${name}@e2e.test`;
const at = (date: string, hours = 8) => new Date(londonMidnight(date).getTime() + hours * 3_600_000);
const add = (name: string, values: Partial<typeof dailySubscribers.$inferInsert> = {}) =>
  db.insert(dailySubscribers).values({ email: address(name), createdAt: at("2026-11-09"), ...values });
const find = (name: string) => db.query.dailySubscribers.findFirst({ where: { email: address(name) } });
const clean = () => db.delete(dailySubscribers).where(like(dailySubscribers.email, "zz-morning-run-%"));

beforeEach(async () => {
  reportJobError.mockClear();
  sendEmail.mockClear();
  sendEmail.mockImplementation(async () => {});
  await db.delete(dailySubscribers);
});
afterEach(clean);

describe("runDailySubscribers", () => {
  it("sends the day's dailies once to a confirmed address and never to a pending one", async () => {
    await add("confirmed", { confirmedAt: at("2026-11-09") });
    await add("pending");
    const first = await runDailySubscribers(baseUrl, at("2026-11-10"));
    expect(first).toMatchObject({ eligible: 1, sent: 1, failed: 0, deleted: 0 });
    expect(sendEmail.mock.calls.map(([email]) => (email as { to: string }).to)).toEqual([address("confirmed")]);
    expect(getDailies).toHaveBeenLastCalledWith("2026-11-10");
    expect((await runDailySubscribers(baseUrl, at("2026-11-10", 20))).eligible).toBe(0);
    expect((await runDailySubscribers(baseUrl, at("2026-11-11"))).sent).toBe(1);
    expect((await find("pending"))?.sentAt).toBeNull();
  });

  it("gives each email its button and one key a day, so a send that was not recorded is not repeated", async () => {
    await add("keyed", { confirmedAt: at("2026-11-09") });
    const { id } = (await find("keyed"))!;
    await runDailySubscribers(baseUrl, at("2026-11-10"));
    expect(sendEmail.mock.calls[0][0]).toMatchObject({
      idempotencyKey: `daily-email/${id}/2026-11-10`,
      oneClickUrl: expect.stringContaining("/api/unsubscribe?token="),
    });
  });

  it("stops at the day's limit and starts the next morning with those left out", async () => {
    for (let i = 0; i < DAILY_EMAIL_MAX_SENDS + 2; i += 1) await add(`many-${i}`, { confirmedAt: at("2026-11-09", i / 60) });
    const first = await runDailySubscribers(baseUrl, at("2026-11-10"));
    expect(first).toMatchObject({ eligible: DAILY_EMAIL_MAX_SENDS + 2, sent: DAILY_EMAIL_MAX_SENDS, failed: 0 });
    expect(reportJobError).toHaveBeenCalledOnce();
    const recipients = () => sendEmail.mock.calls.map(([email]) => (email as { to: string }).to);
    const missed = [address(`many-${DAILY_EMAIL_MAX_SENDS}`), address(`many-${DAILY_EMAIL_MAX_SENDS + 1}`)];
    expect(recipients()).not.toEqual(expect.arrayContaining(missed));
    sendEmail.mockClear();
    await runDailySubscribers(baseUrl, at("2026-11-11"));
    expect(recipients().slice(0, 2)).toEqual(missed);
  });

  it("sends nothing and says so on a day with no dailies, and tries again later", async () => {
    await add("empty-day", { confirmedAt: at("2026-11-09") });
    getDailies.mockResolvedValueOnce([]);
    expect(await runDailySubscribers(baseUrl, at("2026-11-10"))).toMatchObject({ eligible: 1, sent: 0, failed: 0 });
    expect(reportJobError).toHaveBeenCalledOnce();
    expect(sendEmail).not.toHaveBeenCalled();
    expect((await runDailySubscribers(baseUrl, at("2026-11-10", 9))).sent).toBe(1);
  });

  it("leaves out an address a verified account holds, should the fold have missed it", async () => {
    await db.insert(user).values({ id: crypto.randomUUID(), name: "Race", email: address("race"), emailVerified: true });
    try {
      await add("race", { confirmedAt: at("2026-11-09") });
      expect((await runDailySubscribers(baseUrl, at("2026-11-10"))).eligible).toBe(0);
    } finally {
      await db.delete(user).where(like(user.email, "zz-morning-run-%"));
    }
  });

  it("deletes an address left unconfirmed for a week", async () => {
    await add("stale", { createdAt: at("2026-11-01") });
    await add("fresh", { createdAt: at("2026-11-09") });
    expect((await runDailySubscribers(baseUrl, at("2026-11-10"))).deleted).toBe(1);
    expect(await find("stale")).toBeUndefined();
    expect(await find("fresh")).toBeDefined();
  });

  it("leaves a failed send unrecorded, to be tried again", async () => {
    await add("flaky", { confirmedAt: at("2026-11-09") });
    sendEmail.mockRejectedValueOnce(new Error("down"));
    expect(await runDailySubscribers(baseUrl, at("2026-11-10"))).toMatchObject({ sent: 0, failed: 1 });
    expect((await find("flaky"))?.sentAt).toBeNull();
    expect((await runDailySubscribers(baseUrl, at("2026-11-10", 9))).sent).toBe(1);
  });
});
