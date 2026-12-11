import { eq, like } from "drizzle-orm";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "react-email";
import { SITE_URL } from "@/config/site";
import { db } from "@/db";
import { rateLimit, trailReminders } from "@/db/schema";
import { env } from "@/env";

vi.mock("server-only", () => ({}));
const sendEmail = vi.hoisted(() => vi.fn(async (_email: unknown) => {}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));
let clientIp = "203.0.113.1";
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "x-forwarded-for": clientIp, host: "localhost:3000" }),
}));
vi.mock("next/server", () => ({
  after: (task: () => Promise<void>) => task(),
}));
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

const { requestTrailReminder, confirmReminder } =
  await import("./trail-reminder");
const { TRAIL_IP_LIMIT } = await import("@/config/trail");
const { ensureTrailReminder } = await import("@/lib/data/trail-reminders");
const { createTrailConfirmToken } = await import("@/lib/email/trail-confirm");
const { createUnsubscribeToken } = await import("@/lib/email/unsubscribe");
const { unsubscribe } = await import("./unsubscribe");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const idle = { status: "idle" as const };
const address = (name: string) => `zz-trail-action-${name}@e2e.test`;
const rows = () =>
  db
    .select()
    .from(trailReminders)
    .where(like(trailReminders.email, "zz-trail-action-%"));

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
  await db
    .delete(trailReminders)
    .where(like(trailReminders.email, "zz-trail-action-%"));
  await db.delete(rateLimit).where(like(rateLimit.key, "trail-reminder:%"));
}

beforeEach(async () => {
  sendEmail.mockClear();
  clientIp = "203.0.113.1";
  await clean();
});
afterEach(clean);

describe("requestTrailReminder", () => {
  it("gives the same reply for a new, a pending and a confirmed address", async () => {
    const fresh = await requestTrailReminder(
      idle,
      form({ email: address("a") }),
    );
    const again = await requestTrailReminder(
      idle,
      form({ email: address("a") }),
    );
    const [row] = await rows();
    await db
      .update(trailReminders)
      .set({ confirmedAt: new Date() })
      .where(eq(trailReminders.id, row.id));
    const confirmed = await requestTrailReminder(
      idle,
      form({ email: address("a") }),
    );
    expect(fresh).toEqual({ status: "sent", email: address("a") });
    expect(again).toEqual(fresh);
    expect(confirmed).toEqual(fresh);
    expect(await rows()).toHaveLength(1);
  });

  it("links the confirmation email to production on a preview", async () => {
    const before = env.VERCEL_ENV;
    env.VERCEL_ENV = "preview";
    try {
      await requestTrailReminder(idle, form({ email: address("preview") }));
    } finally {
      env.VERCEL_ENV = before;
    }
    const [{ react }] = sendEmail.mock.calls[0] as [{ react: ReactElement }];
    const hrefs = [...(await render(react)).matchAll(/href="([^"]+)"/g)];
    expect(hrefs.length).toBeGreaterThan(0);
    for (const [, href] of hrefs) {
      expect(new URL(href).origin).toBe(SITE_URL);
    }
  });

  it("stores the address lower-cased and pending", async () => {
    await requestTrailReminder(
      idle,
      form({ email: ` ${address("Mixed").toUpperCase()} ` }),
    );
    const [row] = await rows();
    expect(row).toMatchObject({
      email: address("mixed"),
      confirmedAt: null,
      remindedAt: null,
    });
  });

  it("rejects an invalid address without storing anything", async () => {
    const state = await requestTrailReminder(idle, form({ email: "nope" }));
    expect(state.status).toBe("invalid");
    expect(await rows()).toHaveLength(0);
  });

  it("sends one confirmation a day per address and none once confirmed", async () => {
    await requestTrailReminder(idle, form({ email: address("b") }));
    await requestTrailReminder(idle, form({ email: address("b") }));
    expect(sendEmail).toHaveBeenCalledTimes(1);
    await requestTrailReminder(idle, form({ email: address("c") }));
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it("counts a confirmed address against the daily limit too, so every state runs the same queries", async () => {
    const addressCounters = () =>
      db
        .select()
        .from(rateLimit)
        .where(like(rateLimit.key, "trail-reminder:address:%"));
    await db
      .insert(trailReminders)
      .values({ email: address("f"), confirmedAt: new Date() });
    await requestTrailReminder(idle, form({ email: address("f") }));
    expect(sendEmail).not.toHaveBeenCalled();
    expect(await addressCounters()).toHaveLength(1);
  });

  it("keeps the address out of the error when the row cannot be stored", async () => {
    const upper = address("g").toUpperCase();
    const error = await ensureTrailReminder(upper).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toBe("Error: Trail reminder could not be stored");
    expect(error).not.toHaveProperty("cause");
  });

  it("is rate limited per client after the configured number", async () => {
    for (let i = 0; i < TRAIL_IP_LIMIT.max; i += 1) {
      const state = await requestTrailReminder(
        idle,
        form({ email: address(`r${i}`) }),
      );
      expect(state.status).toBe("sent");
    }
    const blocked = await requestTrailReminder(
      idle,
      form({ email: address("r-over") }),
    );
    expect(blocked.status).toBe("limited");
    expect(await rows()).toHaveLength(TRAIL_IP_LIMIT.max);
    clientIp = "203.0.113.2";
    expect(
      (await requestTrailReminder(idle, form({ email: address("other") })))
        .status,
    ).toBe("sent");
  });
});

describe("confirmReminder", () => {
  it("confirms only on the POST, and a tampered token changes nothing", async () => {
    await requestTrailReminder(idle, form({ email: address("d") }));
    const [row] = await rows();
    const token = createTrailConfirmToken(row.id);
    expect((await rows())[0].confirmedAt).toBeNull();

    expect(
      await redirectedTo(() => confirmReminder(form({ token: `${token}x` }))),
    ).toBe("/snowed-in/confirm");
    expect(
      await redirectedTo(() => confirmReminder(form({ token: "junk" }))),
    ).toBe("/snowed-in/confirm");
    expect((await rows())[0].confirmedAt).toBeNull();

    expect(await redirectedTo(() => confirmReminder(form({ token })))).toBe(
      "/snowed-in/confirm?done=1",
    );
    const confirmedAt = (await rows())[0].confirmedAt;
    expect(confirmedAt).not.toBeNull();
    await redirectedTo(() => confirmReminder(form({ token })));
    expect((await rows())[0].confirmedAt).toEqual(confirmedAt);
  });
});

describe("unsubscribe for a trail reminder", () => {
  it("deletes the row on the POST and ignores a bad token", async () => {
    await requestTrailReminder(idle, form({ email: address("e") }));
    const [row] = await rows();
    await redirectedTo(() => unsubscribe(form({ token: "bad.token" })));
    expect(await rows()).toHaveLength(1);
    const url = await redirectedTo(() =>
      unsubscribe(form({ token: createUnsubscribeToken(row.id, "trail") })),
    );
    expect(url).toBe("/unsubscribed");
    expect(await rows()).toHaveLength(0);
  });
});
