import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, eq, lt, lte, or, sql } from "drizzle-orm";
import { isTrailStep } from "@/config/trail";
import { db } from "@/db";
import { hiddenPuzzles, puzzles } from "@/db/schema";
import { getPuzzleModule } from "@/puzzles/registry";
import { addDays, londonMidnight } from "@/utils/london-time";

/** A null `published_at` never compares true, so drafts are excluded too. */
export const isPublished = (table: typeof puzzles) =>
  lte(table.publishedAt, sql`now()`);

/** Published and not hidden: what the Collection, type pages, quick play, the weekly pair and recommendations may show. A hidden puzzle is reached only from the Desk. */
export const isListed = (table: typeof puzzles) =>
  sql`${isPublished(table)} and not exists (select 1 from ${hiddenPuzzles} where ${hiddenPuzzles.puzzleId} = ${table.id})`;

/**
 * What is out on the London day `day`, which the caller takes from the clock: everything due by the day's first
 * instant, and anything else published so far on that day. The day's own releases go by `day`, not `now()`, so a read
 * at midnight keeps them even while the database's clock is a moment behind, and nothing dated after `day` is in it.
 */
export const isDueOn = (day: string) => (table: typeof puzzles) =>
  or(
    lte(table.publishedAt, londonMidnight(day)),
    and(isPublished(table), lt(table.publishedAt, londonMidnight(addDays(day, 1)))),
  )!;

/** `isDueOn` and not hidden. */
export const isListedOn = (day: string) => (table: typeof puzzles) =>
  and(isDueOn(day)(table), sql`not exists (select 1 from ${hiddenPuzzles} where ${hiddenPuzzles.puzzleId} = ${table.id})`)!;

/** The same test in raw SQL, for a query that names the puzzle table `p`. */
export const notHidden = () =>
  sql.raw("not exists (select 1 from hidden_puzzles h where h.puzzle_id = p.id)");

const published = isPublished(puzzles);

/** The payload carries no solution and no session data, so it is cached for everyone and revalidated with the catalogue. */
export async function getPuzzleForPlay(typeKey: string, slug: string) {
  "use cache";
  cacheTag("puzzles");
  const [puzzle] = await db
    .select({
      id: puzzles.id,
      typeKey: puzzles.typeKey,
      slug: puzzles.slug,
      title: puzzles.title,
      difficulty: puzzles.difficulty,
      volumeId: puzzles.volumeId,
      sourceNote: puzzles.sourceNote,
    })
    .from(puzzles)
    .where(
      and(eq(puzzles.typeKey, typeKey), eq(puzzles.slug, slug), published),
    );
  if (!puzzle) {
    cacheLife("unpublished");
    return null;
  }
  cacheLife("hours");
  const payload = await getPuzzleModule(typeKey).load(puzzle.id);
  return { puzzle, payload };
}

export async function getPublishedTypeKey(puzzleId: string) {
  const [row] = await db
    .select({ typeKey: puzzles.typeKey })
    .from(puzzles)
    .where(and(eq(puzzles.id, puzzleId), published));
  return row?.typeKey ?? null;
}

/** Checks one cell against the server-side solution. Null when the type has no per-cell check. */
export async function checkPuzzleCell(
  typeKey: string,
  puzzleId: string,
  row: number,
  col: number,
  value: string,
) {
  const puzzleModule = getPuzzleModule(typeKey);
  if (!puzzleModule.checkCell) return null;
  const [payload, solution] = await Promise.all([
    puzzleModule.load(puzzleId),
    puzzleModule.loadSolution(puzzleId),
  ]);
  return puzzleModule.checkCell(payload, solution, row, col, value);
}

/** The single value at one cell. Null when the type has no per-cell reveal or the cell does not exist. */
export async function revealPuzzleCell(
  typeKey: string,
  puzzleId: string,
  row: number,
  col: number,
) {
  const puzzleModule = getPuzzleModule(typeKey);
  if (!puzzleModule.revealCell) return null;
  return puzzleModule.revealCell(
    await puzzleModule.loadSolution(puzzleId),
    row,
    col,
  );
}

/** Loads the payload and solution server-side and runs the type's checker. */
export async function checkPuzzleAnswer(
  typeKey: string,
  puzzleId: string,
  answer: unknown,
) {
  const puzzleModule = getPuzzleModule(typeKey);
  const [payload, solution, [{ slug }]] = await Promise.all([
    puzzleModule.load(puzzleId),
    puzzleModule.loadSolution(puzzleId),
    db.select({ slug: puzzles.slug }).from(puzzles).where(eq(puzzles.id, puzzleId)),
  ]);
  return puzzleModule.check(payload, solution, answer, isTrailStep(slug));
}

/**
 * The epilogue a correct answer earns, rebuilt from a saved attempt state: the player's own for a solved
 * puzzle. Null when the state is not a correct answer or the type has no epilogue, so it needs no proof
 * of a solve beyond the answer itself.
 */
export async function getEpilogueFromState(
  typeKey: string,
  puzzleId: string,
  state: unknown,
) {
  const result = await checkState(typeKey, puzzleId, state);
  return result?.correct ? (result.epilogue ?? null) : null;
}

/** Whether a saved attempt state is a correct answer. */
export async function isSolvedState(typeKey: string, puzzleId: string, state: unknown) {
  return (await checkState(typeKey, puzzleId, state))?.correct ?? false;
}

/** Runs the checker on a saved attempt state; null when it does not make an answer. */
async function checkState(typeKey: string, puzzleId: string, state: unknown) {
  const puzzleModule = getPuzzleModule(typeKey);
  const attempt = puzzleModule.schema.attemptSchema.safeParse(state);
  if (!attempt.success) return null;
  const answer = puzzleModule.schema.answerSchema.safeParse(
    puzzleModule.answerFromAttempt?.(attempt.data) ?? attempt.data,
  );
  if (!answer.success) return null;
  return checkPuzzleAnswer(typeKey, puzzleId, answer.data);
}
