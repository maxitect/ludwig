import "server-only";
import { db } from "@/db";
import { solutionSchema } from "./schema";

export async function loadSolution(puzzleId: string) {
  const puzzle = await db.query.sceneDifferencePuzzles.findFirst({
    where: { puzzleId },
    columns: {},
    with: {
      differences: {
        columns: {
          differenceIndex: true,
          minX: true,
          minY: true,
          minZ: true,
          maxX: true,
          maxY: true,
          maxZ: true,
          note: true,
        },
        orderBy: { differenceIndex: "asc" },
      },
    },
  });
  if (!puzzle) {
    throw new Error(`Scene difference puzzle not found: ${puzzleId}`);
  }
  return solutionSchema.parse(
    puzzle.differences.map(({ differenceIndex, note, ...box }) => ({
      index: differenceIndex,
      region: {
        min: { x: box.minX, y: box.minY, z: box.minZ },
        max: { x: box.maxX, y: box.maxY, z: box.maxZ },
      },
      note,
    })),
  );
}
