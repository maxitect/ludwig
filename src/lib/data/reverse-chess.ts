import "server-only";
import { and, asc, eq, inArray, not } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { isNewlyPublished } from "@/config/new-puzzles";
import { db } from "@/db";
import { hiddenPuzzles, puzzles, reverseChessProofSteps } from "@/db/schema";
import { harderPuzzleIds } from "@/utils/harder-puzzles";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";
import { getSolvedPuzzleIds } from "./attempts";
import { isDueOn, isListedOn } from "./puzzles";

/** The London day of the next release in The Whole Story, or null. A date only: nothing else of the puzzle is read. */
async function nextWholeStoryDate(today: string) {
  const [next] = await db
    .select({ publishedAt: puzzles.publishedAt })
    .from(puzzles)
    .where(
      and(
        eq(puzzles.typeKey, "reverse-chess"),
        not(isDueOn(today)(puzzles)),
        inArray(
          puzzles.id,
          db.select({ id: reverseChessProofSteps.puzzleId }).from(reverseChessProofSteps),
        ),
        not(
          inArray(puzzles.id, db.select({ id: hiddenPuzzles.puzzleId }).from(hiddenPuzzles)),
        ),
      ),
    )
    .orderBy(asc(puzzles.publishedAt))
    .limit(1);
  return next?.publishedAt ? londonDate(next.publishedAt) : null;
}

export async function getReverseChessHub() {
  "use cache";
  const now = new Date();
  cacheLife(untilLondonMidnight(now));
  cacheTag("puzzles");
  const today = londonDate(now);
  const [rows, nextWholeStory] = await Promise.all([
    db.query.puzzles.findMany({
      where: { typeKey: "reverse-chess", RAW: isListedOn(today) },
      columns: { id: true, slug: true, title: true, difficulty: true, publishedAt: true },
      orderBy: { difficulty: "asc", title: "asc" },
      with: {
        reverseChess: {
          columns: { mode: true },
          with: {
            goal: { columns: { kind: true } },
            // Only whether there are steps: their text is (S).
            proofSteps: { columns: { position: true }, limit: 1 },
          },
        },
      },
    }),
    nextWholeStoryDate(today),
  ]);
  const listed = rows.map(({ reverseChess, publishedAt, ...puzzle }) => {
    if (!reverseChess) {
      throw new Error(`Reverse chess puzzle ${puzzle.slug} has no subtype row`);
    }
    return {
      ...puzzle,
      isNew: isNewlyPublished(publishedAt, now),
      mode: reverseChess.mode,
      proofGame: reverseChess.goal?.kind === "initial_position",
      wholeStory: reverseChess.proofSteps.length > 0,
    };
  });
  return {
    lastMove: listed.filter(({ mode, wholeStory }) => mode === "last_move" && !wholeStory),
    wholeStory: listed.filter(({ wholeStory }) => wholeStory),
    unwind: listed.filter(({ mode, proofGame }) => mode === "unwind" && !proofGame),
    proofGame: listed.filter(({ proofGame }) => proofGame),
    nextWholeStory,
  };
}

/** The ids a solved puzzle's footer leads on to (`harderPuzzleIds`), by what the account has solved. */
export async function getHarderPuzzleIds(
  solvedPuzzle: Pick<Parameters<typeof harderPuzzleIds>[0], "payload" | "difficulty" | "trail">,
) {
  const groupIds = (await getReverseChessHub()).wholeStory.map(({ id }) => id);
  return harderPuzzleIds({ ...solvedPuzzle, groupIds, solvedIds: await getSolvedPuzzleIds(groupIds) });
}
