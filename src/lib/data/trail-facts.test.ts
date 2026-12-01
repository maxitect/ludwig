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
import {
  CASE_CLOSED,
  getCaseClosing,
  getTrailFacts,
  TRAIL_FACT_COLUMNS,
} from "./trail";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const PREFIX = "t185-";

const cleanUp = async () => {
  await db.delete(puzzles).where(eq(puzzles.slug, `${PREFIX}holder`));
  await db.delete(puzzles).where(like(puzzles.slug, `${PREFIX}%`));
};

const ids = {} as {
  inside: string;
  outside: string;
  accusation: string;
  unpublished: string;
  options: Record<"who" | "wrongWho" | "how" | "when", string>;
};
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
    publishedAt: Date | null = null,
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
          publishedAt,
        })
        .returning({ id: puzzles.id });
      await tx
        .insert(accusationPuzzles)
        .values({ puzzleId: row.id, brief: "b" });
      return row.id;
    });
  ids.inside = await make("inside", volume!.id, 901);
  ids.outside = await make("outside", null, null);
  ids.accusation = await make("holder", volume!.id, 902, new Date(0));
  ids.unpublished = await make("unpublished", volume!.id, 903);
  const labels = { who: "Culprit", wrongWho: ELIMINATED, how: "Way in", when: "Hour" };
  const options = await db
    .insert(accusationOptions)
    .values([
      { puzzleId: ids.accusation, kind: "who", position: 0, label: labels.wrongWho },
      { puzzleId: ids.accusation, kind: "who", position: 1, label: labels.who },
      { puzzleId: ids.accusation, kind: "how", position: 0, label: labels.how },
      { puzzleId: ids.accusation, kind: "when", position: 0, label: labels.when },
    ])
    .returning({ id: accusationOptions.id, label: accusationOptions.label });
  const optionId = (label: string) =>
    options.find((option) => option.label === label)!.id;
  ids.options = {
    who: optionId(labels.who),
    wrongWho: optionId(labels.wrongWho),
    how: optionId(labels.how),
    when: optionId(labels.when),
  };
  const facts = await db
    .insert(accusationFacts)
    .values([
      { puzzleId: ids.accusation, position: 0, sentence: SENTENCE, sourcePuzzleId: ids.inside },
      { puzzleId: ids.accusation, position: 1, sentence: OTHER, sourcePuzzleId: ids.outside },
    ])
    .returning({ id: accusationFacts.id });
  await db.insert(accusationFactEliminations).values({
    factId: facts[0].id,
    optionId: ids.options.wrongWho,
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

describe("getCaseClosing", () => {
  const right = () => ({
    who: ids.options.who,
    how: ids.options.how,
    when: ids.options.when,
  });

  it("returns the closing text for the right accusation", async () => {
    expect(await getCaseClosing(ids.accusation, right())).toBe(CASE_CLOSED);
  });

  it("returns nothing for a wrong accusation", async () => {
    expect(
      await getCaseClosing(ids.accusation, {
        ...right(),
        who: ids.options.wrongWho,
      }),
    ).toBeNull();
  });

  it("returns nothing for a puzzle that is not the trail's published accusation", async () => {
    expect(await getCaseClosing(ids.unpublished, right())).toBeNull();
    expect(await getCaseClosing(ids.outside, right())).toBeNull();
    expect(await getCaseClosing(crypto.randomUUID(), right())).toBeNull();
  });
});
