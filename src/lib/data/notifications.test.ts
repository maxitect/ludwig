import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { env } from "@/env";
import {
  attempts,
  dailyPuzzles,
  puzzles,
  troixPuzzles,
  gearDaily,
  user,
  userFavouriteTypes,
  userSettings,
} from "@/db/schema";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { registry } from "@/puzzles/registry";
import { addDays, londonDate, londonMidnight } from "@/utils/london-time";
import { difficulties } from "@/puzzles/gears/presets";
import { seed } from "../../../scripts/seed";
import { generateDailies } from "./gear-dailies";
import {
  clearNotification,
  getDailies,
  selectDailyDigests,
  selectStreakNudges,
} from "./notifications";

type Listed = { url: string };
type Sent = {
  to: string;
  subject: string;
  react: {
    props: {
      dailies: (Listed & { done: boolean })[];
      picks: (Listed & { reason: string })[];
      milestoneDays: number | null;
      unsubscribeUrl: string;
    };
  };
};

const current = vi.hoisted(() => ({ userId: "" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  requireUser: vi.fn(async () => ({ id: current.userId })),
}));
const sendEmail = vi.hoisted(() => vi.fn(async (email: unknown) => void email));
vi.mock("@/lib/email/send", () => ({ sendEmail }));

const { DIGEST_PICKS, runDailyDigest, runStreakNudge } = await import(
  "@/lib/email/dispatch"
);
const { getRecommendations } = await import("./recommendations");
const { readUnsubscribeToken } = await import("@/lib/email/unsubscribe");

const PREFIX = "zz-notify-";
const HOUR = 3_600_000;
const now = new Date();
const today = londonDate(now);
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * HOUR);
const baseUrl = "http://localhost:3000";
let counter = 0;

async function addPuzzle(
  publishedAt: Date | null,
  daily: false | "generated" | "authored" = false,
) {
  const slug = `${PREFIX}${Date.now()}-${counter++}`;
  return db.transaction(async (tx) => {
    const [puzzle] = await tx
      .insert(puzzles)
      .values({
        typeKey: "troix",
        slug,
        title: `Title ${slug}`,
        difficulty: 1,
        publishedAt,
      })
      .returning({ id: puzzles.id, slug: puzzles.slug });
    await tx.insert(troixPuzzles).values({ puzzleId: puzzle.id, size: 6 });
    if (daily) {
      await tx.insert(dailyPuzzles).values({
        typeKey: "troix",
        date: addDays("2100-01-01", counter),
        puzzleId: puzzle.id,
        generatorVersion: daily === "generated" ? 1 : null,
      });
    }
    return puzzle;
  });
}

async function addUser(
  tag: string,
  settings: Partial<typeof userSettings.$inferInsert> = {},
) {
  const userId = await createTestUser(tag);
  await db.update(user).set({ emailVerified: true }).where(eq(user.id, userId));
  await db.insert(userSettings).values({ userId, ...settings });
  return userId;
}

/** One completed attempt on each London day, `daysBack` days before today. */
async function solveOn(userId: string, daysBack: number[]) {
  for (const back of daysBack) {
    const puzzle = await addPuzzle(hoursAgo(24 * 30));
    const completedAt = new Date(
      londonMidnight(addDays(today, -back)).getTime() + 12 * HOUR,
    );
    await db.insert(attempts).values({
      userId,
      puzzleId: puzzle.id,
      startedAt: completedAt,
      completedAt,
      durationMs: 60_000,
    });
  }
}

const idsOf = (rows: { userId: string }[], ids: string[]) =>
  rows.map((row) => row.userId).filter((id) => ids.includes(id));

const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));

beforeAll(async () => {
  await seed({ db, registry, contentDir });
});

afterAll(async () => {
  await db.delete(puzzles).where(like(puzzles.slug, `${PREFIX}%`));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

const emailOf = async (userId: string) =>
  (await db.select({ email: user.email }).from(user).where(eq(user.id, userId)))[0].email;

async function sentTo(userId: string) {
  const email = await emailOf(userId);
  return sendEmail.mock.calls
    .map(([sent]) => sent as Sent)
    .filter((sent) => sent.to === email);
}

const urlOf = (puzzle: { typeKey: string; slug: string }) =>
  `${baseUrl}/puzzles/${puzzle.typeKey}/${puzzle.slug}`;

const settingsOf = async (userId: string) =>
  (await db.select().from(userSettings).where(eq(userSettings.userId, userId)))[0];

describe("daily digest", () => {
  let fan: string;
  let cold: string;
  let off: string;
  let unverified: string;
  let sentToday: string;
  let milestone: string;
  let solver: string;
  let troixDaily: { id: string; typeKey: string; slug: string };
  let completed: { id: string; slug: string };

  beforeAll(async () => {
    const opted = { notifyDigest: true };
    fan = await addUser("dig-fan", opted);
    cold = await addUser("dig-cold", opted);
    off = await addUser("dig-off");
    unverified = await addUser("dig-unverified", opted);
    await db.update(user).set({ emailVerified: false }).where(eq(user.id, unverified));
    sentToday = await addUser("dig-sent", { ...opted, digestSentAt: now });
    milestone = await addUser("dig-ms", opted);
    solver = await addUser("dig-solver", opted);
    await db.insert(userFavouriteTypes).values({ userId: fan, typeKey: "troix" });
    await solveOn(milestone, [1, 2, 3, 4, 5, 6, 7]);

    let daily = (await getDailies(today)).find(({ typeKey }) => typeKey === "troix");
    if (!daily) {
      await addPuzzle(londonMidnight(today), false).then(({ id }) =>
        db.insert(dailyPuzzles).values({ typeKey: "troix", date: today, puzzleId: id }),
      );
      daily = (await getDailies(today)).find(({ typeKey }) => typeKey === "troix");
    }
    troixDaily = daily!;
    completed = await addPuzzle(hoursAgo(24));
    for (let n = 0; n < 3; n++) await addPuzzle(hoursAgo(24));
    await db.insert(userFavouriteTypes).values({ userId: solver, typeKey: "troix" });
    for (const puzzleId of [troixDaily.id, completed.id]) {
      await db.insert(attempts).values({
        userId: solver,
        puzzleId,
        startedAt: now,
        completedAt: now,
        durationMs: 60_000,
      });
    }
  });

  it("logs an error on a day with no dailies, and still sends the picks", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    sendEmail.mockClear();
    await runDailyDigest(baseUrl, new Date("2002-01-01T09:00:00Z"));
    expect(error).toHaveBeenCalledWith("[email] daily digest: no dailies for 2002-01-01");
    const [sent] = await sentTo(cold);
    expect(sent.react.props.dailies).toEqual([]);
    expect(sent.react.props.picks.length).toBeGreaterThan(0);
    error.mockRestore();
  });

  it("selects opted-in, verified users not yet sent one today", async () => {
    const rows = await selectDailyDigests(now);
    expect(idsOf(rows, [fan, cold, off, unverified, sentToday, milestone, solver]).sort()).toEqual(
      [fan, cold, milestone, solver].sort(),
    );
    expect(rows.find((row) => row.userId === milestone)?.milestoneDays).toBe(7);
    expect(rows.find((row) => row.userId === fan)?.milestoneDays).toBeNull();
  });

  it("sends each due user one email with the dailies and picks, and nothing on a second run", async () => {
    sendEmail.mockClear();
    const query = vi.spyOn(db.$client, "query");
    const first = await runDailyDigest(baseUrl, now);
    // users, dailies, completed dailies, candidates and popular types once; five reads and one update each.
    expect(query).toHaveBeenCalledTimes(5 + 6 * first.eligible);
    query.mockRestore();
    expect(first).toEqual({ eligible: first.eligible, sent: first.eligible, failed: 0 });

    const dailies = await getDailies(today);
    for (const id of [fan, cold, milestone, solver]) {
      const emails = await sentTo(id);
      expect(emails).toHaveLength(1);
      expect(emails[0].react.props.dailies.map(({ url }) => url)).toEqual(dailies.map(urlOf));
      expect(emails[0].react.props.picks.length).toBeGreaterThan(0);
      expect(emails[0].react.props.picks.length).toBeLessThanOrEqual(DIGEST_PICKS);
    }
    for (const id of [off, unverified, sentToday]) expect(await sentTo(id)).toEqual([]);
    const [coldEmail] = await sentTo(cold);
    expect(coldEmail.react.props.picks.map(({ reason }) => reason)).toContain("Popular start");

    sendEmail.mockClear();
    expect(await runDailyDigest(baseUrl, now)).toEqual({ eligible: 0, sent: 0, failed: 0 });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("marks a completed daily as done and never picks a completed puzzle", async () => {
    await db.update(userSettings).set({ digestSentAt: null }).where(eq(userSettings.userId, solver));
    sendEmail.mockClear();
    await runDailyDigest(baseUrl, now);
    const [sent] = await sentTo(solver);
    const { dailies, picks } = sent.react.props;
    expect(dailies.filter(({ done }) => done).map(({ url }) => url)).toEqual([urlOf(troixDaily)]);
    expect(dailies.length).toBeGreaterThan(0);
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.map(({ url }) => url)).not.toContain(
      urlOf({ typeKey: "troix", slug: completed.slug }),
    );
  });

  it("picks what the Desk's shelf shows the same user first", async () => {
    for (const id of [fan, cold, solver]) {
      current.userId = id;
      await db.update(userSettings).set({ digestSentAt: null }).where(eq(userSettings.userId, id));
      sendEmail.mockClear();
      await runDailyDigest(baseUrl, new Date());
      const [sent] = await sentTo(id);
      const desk = await getRecommendations();
      expect(sent.react.props.picks.map(({ url, reason }) => ({ url, reason }))).toEqual(
        desk.picks.slice(0, DIGEST_PICKS).map((pick) => ({ url: urlOf(pick), reason: pick.reason })),
      );
    }
  });

  it("unsubscribes from the digest with a link sent under the old `favourites` kind", async () => {
    const payload = Buffer.from(`${fan}.favourites`).toString("base64url");
    const signature = createHmac("sha256", env.BETTER_AUTH_SECRET)
      .update(`unsubscribe:${payload}`)
      .digest("base64url");
    const token = readUnsubscribeToken(`${payload}.${signature}`);
    expect(token).toEqual({ userId: fan, kind: "digest" });
    await clearNotification(fan, "digest");
    expect((await settingsOf(fan)).notifyDigest).toBe(false);
    expect((await settingsOf(cold)).notifyDigest).toBe(true);
  });

  it("lists the gear daily with the others", async () => {
    const date = "2001-06-15";
    await generateDailies(db, registry, { from: date, days: 1, cycle: difficulties });
    const [{ puzzleId }] = await db.select().from(gearDaily).where(eq(gearDaily.date, date));
    try {
      expect((await getDailies(date)).map(({ id }) => id)).toContain(puzzleId);
    } finally {
      await db.delete(puzzles).where(eq(puzzles.id, puzzleId));
    }
  });
});

describe("streak nudge selection", () => {
  const all: string[] = [];
  let one: string;
  let solvedToday: string;
  let atRisk: string;
  let off: string;

  beforeAll(async () => {
    const on = { notifyStreak: true };
    one = await addUser("nud-one", on);
    solvedToday = await addUser("nud-today", on);
    atRisk = await addUser("nud-risk", on);
    off = await addUser("nud-off");
    all.push(one, solvedToday, atRisk, off);
    await solveOn(one, [1]);
    await solveOn(solvedToday, [0, 1, 2]);
    await solveOn(atRisk, [1, 2, 3, 4]);
    await solveOn(off, [1, 2, 3]);
  });

  it("selects only an opted-in player with a streak of 2 or more and no solve today", async () => {
    const rows = await selectStreakNudges(now);
    expect(idsOf(rows, all)).toEqual([atRisk]);
    expect(rows.find((row) => row.userId === atRisk)?.streak).toBe(4);
  });

  it("sends once, never twice in a day, and stops after a solve today", async () => {
    sendEmail.mockClear();
    expect(await runStreakNudge(baseUrl, now)).toEqual({
      eligible: 1,
      sent: 1,
      failed: 0,
    });
    expect(await runStreakNudge(baseUrl, now)).toEqual({
      eligible: 0,
      sent: 0,
      failed: 0,
    });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    await db
      .update(userSettings)
      .set({ nudgeSentAt: null })
      .where(inArray(userSettings.userId, [atRisk]));
    await solveOn(atRisk, [0]);
    expect(idsOf(await selectStreakNudges(now), all)).toEqual([]);
  });
});
