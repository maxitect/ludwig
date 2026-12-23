import { like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { dailySubscribers } from "@/db/schema";
import { londonMidnight } from "@/utils/london-time";

vi.mock("server-only", () => ({}));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: unknown) => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));
const getDailies = vi.hoisted(() =>
  vi.fn(async (_date: string) => [{ id: "1", typeKey: "caesar", slug: "d", title: "T", typeName: "Caesar shift" }]),
);
vi.mock("@/lib/data/notifications", () => ({ getDailies }));

const { runDailySubscribers } = await import("./daily-subscribers");

const baseUrl = "http://localhost:3000";
const address = (name: string) => `zz-morning-run-${name}@e2e.test`;
const at = (date: string, hours = 8) => new Date(londonMidnight(date).getTime() + hours * 3_600_000);
const add = (name: string, values: Partial<typeof dailySubscribers.$inferInsert> = {}) =>
  db.insert(dailySubscribers).values({ email: address(name), createdAt: at("2026-11-09"), ...values });
const find = (name: string) => db.query.dailySubscribers.findFirst({ where: { email: address(name) } });
const clean = () => db.delete(dailySubscribers).where(like(dailySubscribers.email, "zz-morning-run-%"));

beforeEach(async () => {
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
