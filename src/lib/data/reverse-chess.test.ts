import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { puzzles } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { content } from "@/puzzles/reverse-chess/fixtures/content/reverse-chess/dev-two-knights";
import { seed } from "../../../scripts/seed";
import { upsertPuzzle } from "./puzzle-upsert";
import { getReverseChessHub } from "./reverse-chess";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("./attempts", () => ({ getSolvedPuzzleIds: async () => new Set<string>() }));

/** Monday 11 January 2100, when London is on GMT. */
const RELEASE = new Date("2100-01-11T00:00:00Z");
const SLUG = "t333-hub";
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const cleanUp = () => db.delete(puzzles).where(like(puzzles.slug, `${SLUG}%`));

async function publish(slug: string, publishedAt: Date) {
  await upsertPuzzle(db, registry, {
    typeKey: "reverse-chess",
    meta: { slug, title: slug, difficulty: 5, publishedAt },
    content: registry["reverse-chess"].schema.contentSchema.parse(content),
  });
}

/** The hub as built at noon in London on `day`. */
async function hubOn(day: string) {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${day}T12:00:00Z`) });
  try {
    return await getReverseChessHub();
  } finally {
    vi.useRealTimers();
  }
}

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await cleanUp();
  await publish(SLUG, RELEASE);
}, 60_000);

afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("the hub's Whole Story", () => {
  it("before the day holds the date and nothing else about the puzzle", async () => {
    const hub = await hubOn("2100-01-10");
    expect(hub.nextWholeStory).toBe("2100-01-11");
    expect(hub.wholeStory).toEqual([]);
    expect(JSON.stringify(hub)).not.toContain(SLUG);
  });

  it("on the day lists it, marked new, and not under The Last Move", async () => {
    const hub = await hubOn("2100-01-11");
    expect(hub.wholeStory).toEqual([
      expect.objectContaining({ slug: SLUG, isNew: true, difficulty: 5 }),
    ]);
    expect(hub.lastMove.map(({ slug }) => slug)).not.toContain(SLUG);
    expect(hub.nextWholeStory).toBeNull();
    expect(JSON.stringify(hub)).not.toContain("knight");
  });

  it("stops marking it new after two weeks", async () => {
    const hub = await hubOn("2100-01-25");
    expect(hub.wholeStory.map(({ isNew }) => isNew)).toEqual([false]);
  });

  it("names the nearest release while an earlier one is listed", async () => {
    await publish(`${SLUG}-later`, new Date("2100-01-25T00:00:00Z"));
    await publish(`${SLUG}-next`, new Date("2100-01-18T00:00:00Z"));
    const hub = await hubOn("2100-01-11");
    expect(hub.nextWholeStory).toBe("2100-01-18");
    await db.delete(puzzles).where(eq(puzzles.slug, `${SLUG}-next`));
    expect((await hubOn("2100-01-11")).nextWholeStory).toBe("2100-01-25");
  });
});
