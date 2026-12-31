import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { stepPublishedAt, TRAIL_STEPS, TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import {
  dailyPuzzles,
  gearDaily,
  puzzleCategories,
  puzzleTypes,
  puzzles,
  weeklyPuzzles,
} from "@/db/schema";
import { registry } from "@/puzzles/__fixture/registry";
import { difficulties } from "@/puzzles/gears/presets";
import { registry as allTypes } from "@/puzzles/registry";
import { londonMidnight } from "@/utils/london-time";
import { seed } from "../../../scripts/seed";
import { getDesk } from "./desk";
import { generateDailies } from "./gear-dailies";
import { getWeekReleases, getWeekSetPaths } from "./this-week";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: async () => null,
  requireUser: async () => ({ id: "00000000-0000-4000-8000-000000000332", name: "Test" }),
}));

const lookups = {
  categories: [{ key: "__fixture", name: "Fixture", sort: 99 }],
  types: [
    {
      key: "__fixture",
      categoryKey: "__fixture",
      name: "Fixture",
      description: "Test-only type",
      subtypeTable: "fixture_puzzles",
      sort: 99,
    },
  ],
  volumes: [{ slug: TRAIL_VOLUME, title: "The Snowed-In Case", cover: "ink" as const, sort: 5 }],
};

/** Puts step 4 out on Wednesday 7 March 2001 and step 5 on the Thursday. */
const AIR_DATE = "2001-03-10";
const at = (date: string) => londonMidnight(date).toISOString();
const dailies = {
  "daily-sunday": "2001-03-04",
  "daily-monday": "2001-03-05",
  "daily-wednesday": "2001-03-07",
  "daily-thursday": "2001-03-08",
};
const curated: Record<string, string> = {
  "new-tuesday": `publishedAt: new Date("${at("2001-03-06")}")`,
  "old-sunday": `publishedAt: new Date("${at("2001-03-04")}")`,
  "later-thursday": `publishedAt: new Date("${at("2001-03-08")}")`,
  "drawer-tuesday": `publishedAt: new Date("${at("2001-03-06")}"), hidden: { place: "left-top" }`,
  ...Object.fromEntries(
    Object.entries(dailies).map(([slug, date]) => [slug, `publishedAt: new Date("${at(date)}")`]),
  ),
  ...Object.fromEntries(
    Array.from({ length: TRAIL_STEPS }, (_, i) => i + 1).map((step) => [
      `trail-step-${step}`,
      `publishedAt: new Date("${stepPublishedAt(step, AIR_DATE).toISOString()}"), volume: "${TRAIL_VOLUME}", volumePosition: ${step}`,
    ]),
  ),
};

const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-this-week-"));

const cleanUp = async () => {
  await db.delete(puzzles).where(eq(puzzles.typeKey, "__fixture"));
  await db.delete(puzzleTypes).where(eq(puzzleTypes.key, "__fixture"));
  await db.delete(puzzleCategories).where(eq(puzzleCategories.key, "__fixture"));
};

beforeAll(async () => {
  await cleanUp();
  mkdirSync(path.join(contentDir, "__fixture"));
  for (const [slug, meta] of Object.entries(curated)) {
    writeFileSync(
      path.join(contentDir, "__fixture", `${slug}.ts`),
      `export const meta = { slug: "${slug}", title: "${slug}", difficulty: 1, ${meta} };
export const content = { note: "n", items: [{ position: 0, label: "a" }] };
`,
    );
  }
  const result = await seed({ db, registry, contentDir, lookups });
  expect(result.failures).toEqual([]);
  const rows = await db.query.puzzles.findMany({
    where: { typeKey: "__fixture" },
    columns: { id: true, slug: true },
  });
  const ids = new Map(rows.map(({ id, slug }) => [slug, id]));
  await db.insert(dailyPuzzles).values(
    Object.entries(dailies).map(([slug, date]) => ({
      typeKey: "__fixture",
      date,
      puzzleId: ids.get(slug)!,
      generatorVersion: 1,
    })),
  );
}, 60_000);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

async function releasesAt(instant: string) {
  vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(instant) });
  const { days, added, trail, ...week } = await getWeekReleases();
  const fixtures = <T extends { typeKey: string; slug: string }>(rows: T[]) =>
    rows.filter(({ typeKey }) => typeKey === "__fixture").map(({ slug }) => slug);
  return {
    ...week,
    days: days.flatMap(({ date, puzzles }) => fixtures(puzzles).map((slug) => [date, slug])),
    added: fixtures(added),
    trail: fixtures(trail),
  };
}

describe("getWeekReleases", () => {
  it("returns the week so far and nothing unreleased", async () => {
    expect(await releasesAt("2001-03-07T12:00:00Z")).toEqual({
      today: "2001-03-07",
      weekStart: "2001-03-05",
      days: [
        ["2001-03-07", "daily-wednesday"],
        ["2001-03-05", "daily-monday"],
      ],
      added: ["new-tuesday"],
      trail: ["trail-step-1", "trail-step-2", "trail-step-3", "trail-step-4"],
    });
  });

  it("brings out the next day's daily at London midnight, not before", async () => {
    const before = await releasesAt("2001-03-07T23:59:00Z");
    expect(before.days[0]).toEqual(["2001-03-07", "daily-wednesday"]);

    const after = await releasesAt("2001-03-08T00:01:00Z");
    expect(after.days[0]).toEqual(["2001-03-08", "daily-thursday"]);
    expect(after.added).toEqual(["later-thursday", "new-tuesday"]);
    expect(after.trail).toContain("trail-step-5");
  });

  it("lists the gear daily with the day's others, and not the next day's", async () => {
    const dates = ["2001-03-07", "2001-03-08"];
    await generateDailies(db, allTypes, { from: dates[0], days: 2, cycle: difficulties });
    const rows = await db.select().from(gearDaily).where(inArray(gearDaily.date, dates));
    expect(rows).toHaveLength(2);
    try {
      vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
      vi.useFakeTimers({ toFake: ["Date"], now: new Date("2001-03-07T23:59:00Z") });
      const { days, added } = await getWeekReleases();
      const listed = days.flatMap(({ date, puzzles }) =>
        puzzles.filter(({ typeKey }) => typeKey === "gears").map(({ id }) => [date, id]),
      );
      const today = rows.find(({ date }) => date === dates[0])!;
      expect(listed).toEqual([[today.date, today.puzzleId]]);
      expect(added.filter(({ typeKey }) => typeKey === "gears")).toEqual([]);
    } finally {
      await db.delete(puzzles).where(inArray(puzzles.id, rows.map(({ puzzleId }) => puzzleId)));
    }
  });

  it("drops the trail once the Desk's file has gone", async () => {
    expect((await releasesAt("2001-04-02T12:00:00Z")).trail).toEqual([]);
  });
});

describe("the Desk's This week pile", () => {
  it("holds the new and the earlier dailies, and nothing hidden, dated today or tomorrow", async () => {
    vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2001-03-07T12:00:00Z") });
    const { week } = await getDesk();
    expect(week.filter(({ typeKey }) => typeKey === "__fixture").map(({ slug, day }) => [slug, day])).toEqual([
      ["new-tuesday", null],
      ["daily-monday", "Mon 5 Mar"],
    ]);
  });
});

describe("getWeekSetPaths", () => {
  it("is today's dailies and the week's pair, each once, and nothing from an earlier day", async () => {
    const rows = await db.query.puzzles.findMany({
      where: { typeKey: "__fixture", slug: { in: ["new-tuesday", "daily-wednesday"] } },
      columns: { id: true },
      orderBy: { slug: "asc" },
    });
    await db
      .insert(weeklyPuzzles)
      .values(rows.map(({ id }, slot) => ({ weekStart: "2001-03-05", slot: (["first", "second"] as const)[slot], puzzleId: id })));
    vi.stubEnv("TRAIL_AIR_DATE", AIR_DATE);
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2001-03-07T12:00:00Z") });
    const paths = await getWeekSetPaths();
    expect(paths.filter((path) => path.includes("__fixture"))).toEqual([
      "/puzzles/__fixture/daily-wednesday",
      "/puzzles/__fixture/new-tuesday",
    ]);
  });
});
