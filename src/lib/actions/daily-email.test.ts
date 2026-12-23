import { eq, like } from "drizzle-orm";
import type { ReactElement } from "react";
import { render } from "react-email";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { dailySubscribers, rateLimit } from "@/db/schema";

vi.mock("server-only", () => ({}));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: unknown) => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));
let clientIp = "203.0.113.11";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": clientIp, host: "localhost:3000" }),
}));
vi.mock("next/server", () => ({ after: (task: () => Promise<void>) => task() }));
class Redirect extends Error {
  constructor(readonly url: string) {
    super(url);
  }
}
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Redirect(url);
  },
}));

const { requestDailyEmail, confirmDailyEmail } = await import("./daily-email");
const { unsubscribe } = await import("./unsubscribe");
const { DAILY_EMAIL_IP_LIMIT, DAILY_EMAIL_TOTAL_LIMIT } = await import("@/config/daily-email");
const route = await import("@/app/api/unsubscribe/route");
const { createDailyConfirmToken } = await import("@/lib/email/daily-confirm");
const { createUnsubscribeToken } = await import("@/lib/email/unsubscribe");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const idle = { status: "idle" as const };
const address = (name: string) => `zz-morning-action-${name}@e2e.test`;
const ask = (email: string) => requestDailyEmail(idle, form({ email }));
const rows = () =>
  db.select().from(dailySubscribers).where(like(dailySubscribers.email, "zz-morning-action-%"));

async function redirectedTo(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    if (error instanceof Redirect) return error.url;
    throw error;
  }
  return null;
}

async function clean() {
  await db.delete(dailySubscribers).where(like(dailySubscribers.email, "zz-morning-action-%"));
  await db.delete(rateLimit).where(like(rateLimit.key, "daily-email:%"));
}

beforeEach(async () => {
  sendEmail.mockClear();
  clientIp = "203.0.113.11";
  await clean();
});
afterEach(clean);

describe("requestDailyEmail", () => {
  it("stores a pending, lower-cased address and replies the same whatever its state", async () => {
    const fresh = await ask(` ${address("A").toUpperCase()} `);
    const again = await ask(address("a"));
    const [row] = await rows();
    expect(row).toMatchObject({ email: address("a"), confirmedAt: null, sentAt: null });
    await db.update(dailySubscribers).set({ confirmedAt: new Date() }).where(eq(dailySubscribers.id, row.id));
    expect(await ask(address("a"))).toEqual(fresh);
    expect(again).toEqual(fresh);
    expect(fresh).toEqual({ status: "sent", email: address("a") });
  });

  it("sends one confirmation a day per address, with a way to delete the address", async () => {
    await ask(address("b"));
    await ask(address("b"));
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const [{ react }] = sendEmail.mock.calls[0] as [{ react: ReactElement }];
    const html = await render(react);
    expect(html).toContain("/daily-email/confirm?token=");
    expect(html).toContain("/unsubscribe?token=");
  });

  it("rejects an invalid address without storing anything", async () => {
    expect((await ask("nope")).status).toBe("invalid");
    expect(await rows()).toHaveLength(0);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("is rate limited per client", async () => {
    for (let i = 0; i < DAILY_EMAIL_IP_LIMIT.max; i += 1) {
      expect((await ask(address(`r${i}`))).status).toBe("sent");
    }
    expect((await ask(address("over"))).status).toBe("limited");
    expect(await rows()).toHaveLength(DAILY_EMAIL_IP_LIMIT.max);
    expect(sendEmail).toHaveBeenCalledTimes(DAILY_EMAIL_IP_LIMIT.max);
  });

  it("takes so many requests a day from everyone together, so the digest keeps its emails", async () => {
    for (let i = 0; i < DAILY_EMAIL_TOTAL_LIMIT.max; i += 1) {
      clientIp = `203.0.113.${i + 20}`;
      expect((await ask(address(`t${i}`))).status).toBe("sent");
    }
    clientIp = "203.0.113.250";
    // Whatever the address: one already on the list gets the same answer.
    expect((await ask(address("t0"))).status).toBe("limited");
    expect((await ask(address("late"))).status).toBe("limited");
    expect(sendEmail).toHaveBeenCalledTimes(DAILY_EMAIL_TOTAL_LIMIT.max);
  });
});

describe("confirm and unsubscribe", () => {
  it("confirms only on the POST with a good token", async () => {
    await ask(address("c"));
    const [row] = await rows();
    const token = createDailyConfirmToken(row.id);
    expect(await redirectedTo(() => confirmDailyEmail(form({ token: `${token}x` })))).toBe("/daily-email/confirm");
    expect((await rows())[0].confirmedAt).toBeNull();
    expect(await redirectedTo(() => confirmDailyEmail(form({ token })))).toBe(
      `/daily-email/confirm?done=1&token=${token}`,
    );
    expect((await rows())[0].confirmedAt).not.toBeNull();
  });

  it("deletes the address on the unsubscribe POST", async () => {
    await ask(address("d"));
    const [row] = await rows();
    await redirectedTo(() => unsubscribe(form({ token: "bad.token" })));
    expect(await rows()).toHaveLength(1);
    expect(await redirectedTo(() => unsubscribe(form({ token: createUnsubscribeToken(row.id, "daily") })))).toBe(
      "/unsubscribed",
    );
    expect(await rows()).toHaveLength(0);
  });
});

describe("the mail client's unsubscribe button", () => {
  const link = (token: string) => new Request(`http://localhost:3000/api/unsubscribe?token=${token}`);
  const press = (token: string) => route.POST(link(token));

  it("deletes the address on one POST, signed out, and again without complaint", async () => {
    await ask(address("e"));
    const [row] = await rows();
    const token = createUnsubscribeToken(row.id, "daily");
    expect((await press("bad.token")).status).toBe(400);
    expect(await rows()).toHaveLength(1);
    expect((await press(token)).status).toBe(200);
    expect(await rows()).toHaveLength(0);
    expect((await press(token)).status).toBe(200);
  });

  it("changes nothing when the link is only opened", async () => {
    await ask(address("f"));
    const [row] = await rows();
    const token = createUnsubscribeToken(row.id, "daily");
    expect(await redirectedTo(async () => route.GET(link(token)))).toBe(`/unsubscribe?token=${token}`);
    expect(await rows()).toHaveLength(1);
  });
});
