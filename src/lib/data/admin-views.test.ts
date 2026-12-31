import { describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import {
  attemptHints,
  attempts,
  events,
  puzzles,
  trailReminders,
  user,
  userFavouriteTypes,
} from "@/db/schema";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { upsertEventKinds } from "./analytics";
import { storeWebDay, upsertWebDimensions } from "./web-analytics";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminAccountList, getAdminAccount, getAdminAccountAttempts, getAdminAccountSolves } =
  await import("./admin-accounts");
const { getAdminPuzzle, getAdminPuzzleSeries, getAdminPuzzleSolvers, getAdminPuzzleStats, getAdminPuzzleTypes, getAdminTypePuzzles } =
  await import("./admin-puzzles");
const {
  getAdminGoLinks,
  getAdminTopPaths,
  getAdminTrafficCountries,
  getAdminTrafficDimensions,
  getAdminTrafficSeries,
} = await import("./admin-traffic");
const { getAdminAccountSeries, getAdminAccountTotals, getAdminConsentSeries, getAdminEmails, getAdminTrail } =
  await import("./admin-overview");

/** 12:00 on 10 March 2026 in London. */
const NOW = new Date("2026-03-10T12:00:00Z");

const row = (extra: Record<string, string | number>) => ({ visitors: 2, pageviews: 6, ...extra });
const webDay = (day: string, extra = {}) => ({
  day,
  total: row({}),
  paths: [row({ requestPath: "/", pageviews: 9 }), row({ requestPath: "/go/print" }), row({ requestPath: "/about" })],
  dimensions: {
    referrerHostname: [row({ referrerHostname: "" }), row({ referrerHostname: "example.org" })],
    country: [row({ country: "GB" })],
    deviceType: [row({ deviceType: "mobile" })],
    osName: [row({ osName: "iOS" })],
    browserName: [row({ browserName: "Safari" })],
    route: [row({ route: "/" })],
    ...extra,
  },
});

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await upsertWebDimensions(tx);
  await tx.execute(sql`delete from daily_event_counts`);
  await tx.execute(sql`delete from web_daily_totals`);
  await createFixtureSubtype(tx);
  const [{ id: puzzleId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "one", title: "One", difficulty: 2, publishedAt: new Date("2026-01-01T00:00:00Z") })
    .returning({ id: puzzles.id });
  const [ann, bob] = await tx
    .insert(user)
    .values([
      { name: "Ann", email: "Ann_100%@t264.test", emailVerified: true, createdAt: new Date("2026-03-09T09:00:00Z") },
      { name: "Bob", email: "bob@t264.test", createdAt: new Date("2026-01-09T09:00:00Z") },
    ])
    .returning({ id: user.id });
  const [attempt] = await tx
    .insert(attempts)
    .values([
      { userId: ann.id, puzzleId, startedAt: new Date("2026-03-09T10:00:00Z"), completedAt: new Date("2026-03-09T10:05:00Z"), durationMs: 300_000 },
      { userId: bob.id, puzzleId, startedAt: new Date("2026-03-08T10:00:00Z") },
    ])
    .returning({ id: attempts.id });
  await tx.insert(attemptHints).values([
    { attemptId: attempt.id, kind: "check_cell" },
    { attemptId: attempt.id, kind: "reveal_all" },
  ]);
  await tx.insert(userFavouriteTypes).values({ userId: ann.id, typeKey: "fx" });
  await tx.insert(trailReminders).values({ email: "ann_100%@t264.test", confirmedAt: new Date(), remindedAt: new Date() });
  const play = (kindKey: "puzzle_started" | "puzzle_solved" | "hint_used", at: string) => ({
    kindKey,
    occurredAt: new Date(at),
    puzzleId,
    signedIn: false,
    deviceType: "desktop" as const,
  });
  await tx.insert(events).values([
    play("puzzle_started", "2026-03-09T10:00:00Z"),
    play("puzzle_started", "2026-03-09T11:00:00Z"),
    play("puzzle_solved", "2026-03-09T11:30:00Z"),
    play("hint_used", "2026-03-09T11:10:00Z"),
  ]);
  await storeWebDay(webDay("2026-03-08"), tx);
  await storeWebDay(webDay("2026-03-09"), tx);
  return { puzzleId, ann: ann.id, bob: bob.id };
}

const inTx = <T>(read: (ids: Awaited<ReturnType<typeof setUp>>, tx: Tx) => Promise<T>) =>
  rolledBack(async (tx) => read(await setUp(tx), tx));

describe("traffic", () => {
  it("ends at the last stored day, not today, and leaves a day with no row empty", async () => {
    const result = await inTx((_, tx) => getAdminTrafficSeries("7", NOW, tx));
    expect(result.end).toBe("2026-03-09");
    expect(result.coverage).toEqual({ days: 2, first: "2026-03-08", last: "2026-03-09" });
    expect(result.points.map(({ day, pageViews }) => [day, pageViews])).toEqual([
      ["2026-03-03", null], ["2026-03-04", null], ["2026-03-05", null], ["2026-03-06", null],
      ["2026-03-07", null], ["2026-03-08", 6], ["2026-03-09", 6],
    ]);
  });

  it("ends two days back before the morning import, with a missing day in the middle as a gap", async () => {
    const { week, month } = await inTx(async (_, tx) => {
      await tx.execute(sql`delete from web_daily_totals`);
      for (const day of ["2026-03-05", "2026-03-06", "2026-03-08"]) await storeWebDay(webDay(day), tx);
      return {
        week: await getAdminTrafficSeries("7", NOW, tx),
        month: await getAdminTrafficSeries("30", NOW, tx),
      };
    });
    expect(week.points).toHaveLength(7);
    expect(month.points).toHaveLength(30);
    expect([week.points[0].day, month.points[0].day]).toEqual(["2026-03-02", "2026-02-07"]);
    expect(week.points.at(-1)).toEqual({ day: "2026-03-08", visitors: 2, pageViews: 6 });
    expect(week.points.at(-2)).toEqual({ day: "2026-03-07", visitors: null, pageViews: null });
  });

  it("takes a left-out country's figures off each day, and nothing off a day with no row for it", async () => {
    const { all, without, countries } = await inTx(async (_, tx) => {
      await tx.execute(sql`delete from web_daily_totals`);
      const day = (name: string, country: Record<string, string | number>[]) =>
        storeWebDay({ ...webDay(name, { country }), total: { visitors: 50, pageviews: 90 } }, tx);
      await day("2026-03-07", [row({ country: "XA", visitors: 30, pageviews: 31 }), row({ country: "XB" })]);
      await day("2026-03-08", [row({ country: "XB", visitors: 5, pageviews: 8 }), row({ country: "", visitors: 4, pageviews: 4 })]);
      await day("2026-03-09", [row({ country: "XA", visitors: 7, pageviews: 9 }), row({ country: "", visitors: 9, pageviews: 9 })]);
      return {
        all: await getAdminTrafficSeries("7", NOW, tx),
        without: await getAdminTrafficSeries("7", NOW, tx, "XA"),
        countries: await getAdminTrafficCountries("7", NOW, tx),
      };
    });
    const figures = ({ points }: typeof all) =>
      points.slice(-3).map(({ visitors, pageViews }) => [visitors, pageViews]);
    expect(figures(all)).toEqual([[50, 90], [50, 90], [50, 90]]);
    expect(figures(without)).toEqual([[20, 59], [50, 90], [43, 81]]);
    expect(without.points.slice(0, -3)).toEqual(all.points.slice(0, -3));
    expect(without.coverage).toEqual(all.coverage);
    expect(countries).toEqual(["XA", "XB"]);
  });

  it("ranks paths and keeps the /go/ links in their own list", async () => {
    const { paths, go } = await inTx(async (_, tx) => ({
      paths: await getAdminTopPaths("7", NOW, tx),
      go: await getAdminGoLinks("7", NOW, tx),
    }));
    expect(paths.map(({ path, pageViews }) => [path, pageViews])).toEqual([["/", 18], ["/about", 12]]);
    expect(go).toEqual([{ path: "/go/print", visitors: 4, pageViews: 12 }]);
  });

  it("lists the top values of every dimension, an empty referrer included", async () => {
    const dimensions = await inTx((_, tx) => getAdminTrafficDimensions("7", NOW, tx));
    expect(dimensions.referrerHostname.map(({ value }) => value).sort()).toEqual(["", "example.org"]);
    expect(dimensions.country).toEqual([{ dimension: "country", value: "GB", visitors: 4, pageViews: 12 }]);
    expect(Object.keys(dimensions)).toHaveLength(6);
  });
});

describe("accounts", () => {
  it("lists, searches (a % in the search is not a wildcard) and sorts accounts", async () => {
    const result = await inTx(async (_, tx) => ({
      all: await getAdminAccountList({ q: "t264", sort: "created", descending: true, page: 1 }, tx),
      percent: await getAdminAccountList({ q: "100%", sort: "name", descending: false, page: 1 }, tx),
      none: await getAdminAccountList({ q: "zzz-nobody", sort: "solved", descending: true, page: 1 }, tx),
      bySolved: await getAdminAccountList({ q: "t264", sort: "solved", descending: true, page: 1 }, tx),
    }));
    expect(result.all.accounts.map(({ name }) => name)).toEqual(["Ann", "Bob"]);
    expect(result.all.total).toBe(2);
    expect(result.percent.accounts.map(({ name }) => name)).toEqual(["Ann"]);
    expect(result.none).toEqual({ accounts: [], total: 0 });
    expect(result.bySolved.accounts[0]).toMatchObject({ name: "Ann", started: 1, solved: 1, favourites: "fx", lastPuzzle: "One", streak: 0 });
  });

  it("shows one account's details, attempts and solves, and nothing for an unknown id", async () => {
    const result = await inTx(async ({ ann }, tx) => ({
      account: await getAdminAccount(ann, tx),
      attempts: await getAdminAccountAttempts(ann, tx),
      solves: await getAdminAccountSolves(ann, "30", NOW, tx),
      unknown: await getAdminAccount("not-a-uuid", tx),
      missing: await getAdminAccount("11111111-1111-4111-8111-111111111111", tx),
    }));
    expect(result.account).toMatchObject({ name: "Ann", started: 1, solved: 1, onTrailList: true, emailVerified: true });
    expect(result.attempts).toMatchObject([{ title: "One", checks: 1, hints: 2, reveals: 1, durationMs: 300_000 }]);
    expect(result.solves.types).toEqual([{ name: "fx", started: 1, solved: 1 }]);
    expect(result.solves.points.find(({ day }) => day === "2026-03-09")).toEqual({ day: "2026-03-09", solves: 1 });
    expect(result.unknown).toBeNull();
    expect(result.missing).toBeNull();
  });

  it("a deleted account is gone from every view", async () => {
    const after = await inTx(async ({ ann }, tx) => {
      await tx.delete(user).where(sql`${user.id} = ${ann}`);
      return {
        list: await getAdminAccountList({ q: "t264", sort: "created", descending: true, page: 1 }, tx),
        account: await getAdminAccount(ann, tx),
        attempts: await getAdminAccountAttempts(ann, tx),
      };
    });
    expect(after.list.accounts.map(({ name }) => name)).toEqual(["Bob"]);
    expect(after.account).toBeNull();
    expect(after.attempts).toEqual([]);
  });
});

describe("puzzles", () => {
  it("ranks types and a type's puzzles, and reads one puzzle", async () => {
    const result = await inTx(async ({ puzzleId }, tx) => ({
      types: await getAdminPuzzleTypes("7", NOW, tx),
      type: await getAdminTypePuzzles("fx", "7", NOW, tx),
      unknown: await getAdminTypePuzzles("nope", "7", NOW, tx),
      puzzle: await getAdminPuzzle("fx", "one", tx),
      missing: await getAdminPuzzle("fx", "two", tx),
      series: await getAdminPuzzleSeries(puzzleId, "7", NOW, tx),
      stats: await getAdminPuzzleStats(puzzleId, "7", NOW, tx),
      solvers: await getAdminPuzzleSolvers(puzzleId, tx),
    }));
    expect(result.types[0]).toMatchObject({ key: "fx", puzzles: 1, starts: 2, solves: 1 });
    expect(result.type.puzzles).toMatchObject([{ slug: "one", starts: 2, solves: 1 }]);
    expect(result.unknown.type).toBeNull();
    expect(result.puzzle).toMatchObject({ title: "One", typeName: "fx" });
    expect(result.missing).toBeNull();
    expect(result.series.events.find(({ day }) => day === "2026-03-09")).toEqual({ day: "2026-03-09", starts: 2, solves: 1 });
    expect(result.series.accounts.find(({ day }) => day === "2026-03-09")).toEqual({ day: "2026-03-09", starts: 1, solves: 1 });
    expect(result.stats).toEqual({
      played: { starts: 2, solves: 1, hints: 1 },
      solved: { solves: 1, medianMs: 300_000, hintsPerSolve: 2 },
    });
    expect(result.solvers).toMatchObject([{ name: "Ann", durationMs: 300_000, hints: 2 }]);
  });
});

describe("overview", () => {
  it("reads new and active accounts, the consent share, the trail and the emails", async () => {
    const result = await inTx(async (_, tx) => ({
      accounts: await getAdminAccountSeries("7", NOW, tx),
      consent: await getAdminConsentSeries("7", NOW, tx),
      trail: await getAdminTrail("7", NOW, tx),
      emails: await getAdminEmails("7", NOW, tx),
      totals: await getAdminAccountTotals(tx),
    }));
    expect(result.accounts.points.find(({ day }) => day === "2026-03-09")).toEqual({ day: "2026-03-09", created: 1, active: 1 });
    expect(result.accounts.points.find(({ day }) => day === "2026-03-08")).toEqual({ day: "2026-03-08", created: 0, active: 1 });
    expect(result.consent.points.find(({ day }) => day === "2026-03-09")).toEqual({ day: "2026-03-09", consented: 0, play: 3 });
    expect(result.trail.reminders).toMatchObject({ signedUp: expect.any(Number), confirmed: expect.any(Number) });
    expect(result.emails.reminders).toBeGreaterThanOrEqual(1);
    expect(result.totals.accounts).toBeGreaterThanOrEqual(2);
  });
});
