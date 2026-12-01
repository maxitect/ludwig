import "server-only";
import { db } from "@/db";
import { solutionSchema } from "./schema";

export async function loadSolution(puzzleId: string) {
  const puzzle = await db.query.accusationPuzzles.findFirst({
    where: { puzzleId },
    columns: { summingUp: true },
    with: {
      facts: {
        columns: { position: true, sentence: true },
        orderBy: { position: "asc" },
        with: { eliminations: { columns: { optionId: true } } },
      },
    },
  });
  if (!puzzle) throw new Error(`Accusation solution not found: ${puzzleId}`);
  return solutionSchema.parse({
    summingUp: puzzle.summingUp,
    facts: puzzle.facts.map(({ eliminations, ...fact }) => ({
      ...fact,
      eliminatedOptionIds: eliminations.map(({ optionId }) => optionId),
    })),
  });
}
