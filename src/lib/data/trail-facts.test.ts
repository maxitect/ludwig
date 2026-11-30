import { eq, like, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import {
  accusationFactEliminations,
  accusationFacts,
  accusationOptions,
  accusationPuzzles,
  puzzles,
  volumes,
} from "@/db/schema";
import { getTrailFacts, TRAIL_FACT_COLUMNS } from "./trail";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const PREFIX = "t185-";

const cleanUp = async () => {
  await db.delete(puzzles).where(eq(puzzles.slug, `${PREFIX}holder`));
  await db.delete(puzzles).where(like(puzzles.slug, `${PREFIX}%`));
};

const ids = {} as { inside: string; outside: string };
const SENTENCE = "The window was frozen shut under unbroken snow.";
const OTHER = "A fact about a puzzle outside the trail.";
const ELIMINATED = "Eliminated option label that must not be read";

beforeAll(async () => {
  await cleanUp();
  await db.execute(
    sql`insert into puzzle_categories (key, name, sort) values ('accusation-test', 'at', 99) on conflict (key) do nothing`,
  );
  await db.execute(sql`
    insert into puzzle_types (key, category_key, name, description, subtype_table, sort)
    values ('accusation', 'accusation-test', 'accusation', 'accusation', 'accusation_puzzles', 1)
    on conflict (key) do nothing
  `);
  await db
    .insert(volumes)
    .values({ slug: TRAIL_VOLUME, title: "The Snowed-In Case", cover: "ink", sort: 5 })
    .onConflictDoNothing();
  const volume = await db.query.volumes.findFirst({
    where: { slug: TRAIL_VOLUME },
    columns: { id: true },
  });
  const make = (
    slug: string,
    volumeId: string | null,
    volumePosition: number | null,
  ) =>
    db.transaction(async (tx) => {
      const [row] = await tx
        .insert(puzzles)
        .values({
          typeKey: "accusation",
          slug: `${PREFIX}${slug}`,
          title: slug,
          difficulty: 1,
          volumeId,
          volumePosition,
        })
        .returning({ id: puzzles.id });
      await tx
        .insert(accusationPuzzles)
        .values({ puzzleId: row.id, brief: "b" });
      return row.id;
    });
  ids.inside = await make("inside", volume!.id, 901);
  ids.outside = await make("outside", null, null);
  const accusation = await make("holder", volume!.id, 902);
  const [option] = await db
    .insert(accusationOptions)
    .values({ puzzleId: accusation, kind: "who", position: 0, label: ELIMINATED })
    .returning({ id: accusationOptions.id });
  const facts = await db
    .insert(accusationFacts)
    .values([
      { puzzleId: accusation, position: 0, sentence: SENTENCE, sourcePuzzleId: ids.inside },
      { puzzleId: accusation, position: 1, sentence: OTHER, sourcePuzzleId: ids.outside },
    ])
    .returning({ id: accusationFacts.id });
  await db.insert(accusationFactEliminations).values({
    factId: facts[0].id,
    optionId: option.id,
  });
}, 60_000);

afterAll(cleanUp);

describe("getTrailFacts", () => {
  it("selects only the sentence and its step, never an elimination", () => {
    expect(Object.keys(TRAIL_FACT_COLUMNS).toSorted()).toEqual([
      "sentence",
      "sourcePuzzleId",
    ]);
  });

  it("returns each trail step's fact sentence by the step's puzzle id", async () => {
    const facts = await getTrailFacts();
    expect(facts[ids.inside]).toBe(SENTENCE);
  });

  it("leaves out facts about puzzles outside the trail volume", async () => {
    const facts = await getTrailFacts();
    expect(facts[ids.outside]).toBeUndefined();
    expect(Object.values(facts)).not.toContain(OTHER);
  });

  it("holds sentences only: no option label or id appears in the result", async () => {
    const facts = await getTrailFacts();
    expect(JSON.stringify(facts)).not.toContain(ELIMINATED);
    expect(Object.values(facts).every((value) => typeof value === "string")).toBe(true);
  });
});
