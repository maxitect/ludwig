import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { puzzles } from "@/db/schema";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { registry } from "@/puzzles/registry";
import { londonDate, londonMidnight } from "@/utils/london-time";
import { content as caesar } from "../../../content/caesar/open-door";
import { seed } from "../../../scripts/seed";
import { upsertPuzzle } from "./puzzle-upsert";

const current = vi.hoisted(() => ({ userId: "" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: vi.fn(async () => null),
  requireUser: vi.fn(async () => ({ id: current.userId, name: "Test" })),
}));

const { getDailies } = await import("./notifications");
const { getDesk } = await import("./desk");
const { getWeekReleases } = await import("./this-week");
const { pickPuzzle } = await import("@/lib/actions/quick-play");

/** A Monday in British Summer Time, long past, so the database counts it published whatever today is. */
const DATE = "2003-06-02";
const SLUG = "zz-daily-cipher";
const EVE = new Date("2003-06-01T22:59:00Z");
const DAY = new Date("2003-06-01T23:01:00Z");

const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
let puzzleId = "";

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  current.userId = await createTestUser("daily-cipher");
  ({ id: puzzleId } = await upsertPuzzle(db, registry, {
    typeKey: "caesar",
    meta: { slug: SLUG, title: "Daily cipher, 2 June", difficulty: 1, daily: DATE },
    content: caesar,
  }));
}, 120_000);

afterAll(async () => {
  vi.useRealTimers();
  await db.delete(puzzles).where(like(puzzles.slug, `${SLUG}%`));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

const at = (now: Date) => vi.useFakeTimers({ toFake: ["Date"], now });
const slugs = (list: { slug: string }[]) => list.map(({ slug }) => slug);

async function reads() {
  const today = londonDate(new Date());
  const week = await getWeekReleases();
  const pick = await pickPuzzle({ kind: "cipher", solvedIds: [], resumeIds: [], offeredIds: [] });
  return {
    today,
    desk: slugs((await getDesk()).today),
    digest: slugs(await getDailies(today)),
    thisWeek: slugs(week.days.flatMap(({ puzzles }) => puzzles)),
    quickPlay: pick.status === "pick" ? pick.puzzleId : pick.status,
  };
}

describe("a daily cipher", () => {
  it("is released at London midnight", async () => {
    const [row] = await db.select({ publishedAt: puzzles.publishedAt }).from(puzzles).where(eq(puzzles.id, puzzleId));
    expect(row.publishedAt).toEqual(londonMidnight(DATE));
  });

  it("is on none of the day's reads at 23:59 London the evening before", async () => {
    at(EVE);
    const seen = await reads();
    expect(seen.today).toBe("2003-06-01");
    expect(seen.desk).not.toContain(SLUG);
    expect(seen.digest).not.toContain(SLUG);
    expect(seen.thisWeek).not.toContain(SLUG);
    expect(seen.quickPlay).not.toBe(puzzleId);
  });

  it("is on the Desk's Today shelf, in the digest, This Week and quick play at 00:01 London", async () => {
    at(DAY);
    const seen = await reads();
    expect(seen.today).toBe(DATE);
    expect(seen.desk).toContain(SLUG);
    expect(seen.digest).toContain(SLUG);
    expect(seen.thisWeek).toContain(SLUG);
    expect(seen.quickPlay).toBe(puzzleId);
  });
});
