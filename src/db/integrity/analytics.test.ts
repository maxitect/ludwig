import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { events, puzzles, visitors } from "@/db/schema";
import { upsertEventKinds } from "@/lib/data/analytics";
import {
  createFixtureSubtype,
  pgError,
  pgErrorCode,
  rolledBack,
  type Tx,
} from "./harness";

const INTEGRITY_VIOLATION = "23000";
const CHECK_VIOLATION = "23514";

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await createFixtureSubtype(tx);
  const [puzzle] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "one", title: "One", difficulty: 1 })
    .returning({ id: puzzles.id });
  return puzzle.id;
}

const base = { signedIn: false, deviceType: "desktop" } as const;

describe("events_require_kind_columns", () => {
  it("accepts a landing with a source and no puzzle, and a puzzle event with a puzzle and no utm", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await setUp(tx);
        await tx
          .insert(events)
          .values({ ...base, kindKey: "landing", utmSource: "t255" });
        await tx
          .insert(events)
          .values({ ...base, kindKey: "puzzle_solved", puzzleId });
      }),
    ).toBeUndefined();
  });

  it("rejects a puzzle_solved without a puzzle_id", async () => {
    const error = await pgError(async (tx) => {
      await setUp(tx);
      await tx.insert(events).values({ ...base, kindKey: "puzzle_solved" });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/needs a puzzle_id/);
  });

  it("rejects a landing with a puzzle_id", async () => {
    const error = await pgError(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx
        .insert(events)
        .values({ ...base, kindKey: "landing", utmSource: "a", puzzleId });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/takes no puzzle_id/);
  });

  it("stores a printed event with a puzzle and rejects one without", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await setUp(tx);
        await tx.insert(events).values({ ...base, kindKey: "printed", puzzleId });
      }),
    ).toBeUndefined();
    const error = await pgError(async (tx) => {
      await setUp(tx);
      await tx.insert(events).values({ ...base, kindKey: "printed" });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/needs a puzzle_id/);
  });

  it("rejects a landing without a source and a puzzle event with utm fields", async () => {
    expect(
      (
        await pgError(async (tx) => {
          await setUp(tx);
          await tx.insert(events).values({ ...base, kindKey: "landing" });
        })
      )?.message,
    ).toMatch(/needs a utm_source/);
    expect(
      (
        await pgError(async (tx) => {
          const puzzleId = await setUp(tx);
          await tx.insert(events).values({
            ...base,
            kindKey: "hint_used",
            puzzleId,
            utmCampaign: "x",
          });
        })
      )?.message,
    ).toMatch(/takes no utm fields/);
  });

  it("rejects a country that is not two capital letters", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx.insert(events).values({
          ...base,
          kindKey: "landing",
          utmSource: "a",
          country: "gb",
        });
      }),
    ).toBe(CHECK_VIOLATION);
  });
});

describe("events.visitor_id", () => {
  it("is set to null when the visitor is deleted, and the event stays", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      const [visitor] = await tx
        .insert(visitors)
        .values({ id: crypto.randomUUID() })
        .returning({ id: visitors.id });
      await tx.insert(events).values({
        ...base,
        kindKey: "landing",
        utmSource: "a",
        visitorId: visitor.id,
      });
      await tx.delete(visitors).where(eq(visitors.id, visitor.id));
      return tx.select({ visitorId: events.visitorId }).from(events);
    });
    expect(result).toEqual([{ visitorId: null }]);
  });
});
