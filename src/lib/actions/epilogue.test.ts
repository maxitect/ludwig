import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { anagramPuzzles, attempts, puzzles } from "@/db/schema";
import { getSolvedEpilogue } from "@/lib/data/attempts";
import { fixtureContent } from "@/puzzles/accusation/fixture";
import { load } from "@/puzzles/accusation/load";
import { accusationModule } from "@/puzzles/accusation/module";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ toString: () => "" }),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));
vi.mock("@/lib/auth", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth")>();
  const api = Object.create(original.auth.api, {
    getSession: {
      value: async () =>
        session.userId ? { user: { id: session.userId } } : null,
    },
  });
  return { ...original, auth: { ...original.auth, api } };
});

const { checkAnswer, revealEpilogue, saveState } = await import(
  "@/lib/actions/puzzles"
);

const full = { mode: "full" as const, durationMs: 1000 };
const SUMMING_UP = "The cord, at eight: the long way round.";
let puzzleId: string;
let userId: string;
let choice: (kind: "who" | "how" | "when", label: string) => string;

const attemptOf = (labels: [string, string, string]) => ({
  choices: (["who", "how", "when"] as const).map((kind, index) => ({
    kind,
    optionId: choice(kind, labels[index]),
  })),
});
const right = () => attemptOf(["Dunn", "The cord", "Eight"]);
const wrong = () => attemptOf(["Pell", "The cord", "Eight"]);

const removePuzzles = async () => {
  await db.delete(puzzles).where(eq(puzzles.slug, "t195-accusation"));
  await db.delete(puzzles).where(sql`${puzzles.slug} like 't195-%'`);
};

beforeAll(async () => {
  await db.execute(
    sql`insert into puzzle_categories (key, name, sort) values ('epilogue-t195', 'ep', 99) on conflict (key) do nothing`,
  );
  await db.execute(sql`
    insert into puzzle_types (key, category_key, name, description, subtype_table, sort)
    values ('accusation', 'epilogue-t195', 'accusation', 'accusation', 'accusation_puzzles', 1),
           ('anagram', 'epilogue-t195', 'an', 'an', 'anagram_puzzles', 2)
    on conflict (key) do nothing`);
  await removePuzzles();
  await db.transaction(async (tx) => {
    const sources = await tx
      .insert(puzzles)
      .values(
        ["step-1", "step-2", "step-3"].map((slug) => ({
          typeKey: "anagram",
          slug: `t195-${slug}`,
          title: slug,
          difficulty: 1,
        })),
      )
      .returning({ id: puzzles.id });
    await tx.insert(anagramPuzzles).values(
      sources.map(({ id }) => ({ puzzleId: id, answer: "abc", scrambleSeed: 1 })),
    );
  });
  puzzleId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "accusation",
        slug: "t195-accusation",
        title: "t195",
        difficulty: 1,
        publishedAt: new Date(Date.now() - 1000),
      })
      .returning({ id: puzzles.id });
    await accusationModule.upsertContent(tx, row.id, {
      ...fixtureContent,
      summingUp: SUMMING_UP,
      facts: fixtureContent.facts.map((fact) => ({
        ...fact,
        source: { ...fact.source, slug: `t195-${fact.source.slug}` },
      })),
    });
    return row.id;
  });
  const { options } = await load(puzzleId);
  choice = (kind, label) => {
    const found = options.find(
      (option) => option.kind === kind && option.label === label,
    );
    if (!found) throw new Error(`no option ${label}`);
    return found.id;
  };
  userId = await createTestUser("t195");
});

afterAll(async () => {
  await removePuzzles();
  await deleteTestUsers();
});

beforeEach(async () => {
  session.userId = userId;
  await db.delete(attempts).where(eq(attempts.userId, userId));
});

describe("the epilogue of a solved puzzle", () => {
  it("is read for a signed-in account that solved it, summing-up last", async () => {
    await saveState(puzzleId, right());
    const [who, how, when] = right().choices;
    await checkAnswer(
      puzzleId,
      { who: who.optionId, how: how.optionId, when: when.optionId },
      full,
    );
    const lines = await getSolvedEpilogue(userId, puzzleId, "accusation");
    expect(Array.isArray(lines)).toBe(true);
    expect(lines?.at(-1)).toBe(SUMMING_UP);
  });

  it("is null for an account that has not solved it, whatever it saved", async () => {
    await saveState(puzzleId, right());
    expect(await getSolvedEpilogue(userId, puzzleId, "accusation")).toBeNull();
  });

  it("comes back to a signed-out player only for the right stored answer", async () => {
    session.userId = null;
    expect(await revealEpilogue(puzzleId, right())).toEqual(
      expect.arrayContaining([SUMMING_UP]),
    );
    expect(await revealEpilogue(puzzleId, wrong())).toBeNull();
    expect(await revealEpilogue(puzzleId, { choices: [] })).toBeNull();
    expect(await revealEpilogue(puzzleId, "tampered")).toBeNull();
    expect(await revealEpilogue("not-a-uuid", right())).toBeNull();
  });

  it("is not offered to a signed-in session, which gets it with the page", async () => {
    expect(await revealEpilogue(puzzleId, right())).toBeNull();
  });
});
