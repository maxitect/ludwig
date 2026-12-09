import "server-only";
import { db } from "@/db";
import { payloadSchema } from "./schema";
import { getScene } from "./scenes";

/** Only the difference indexes are read, to count them. The regions and notes stay in `loadSolution`. */
export async function load(puzzleId: string) {
  const puzzle = await db.query.sceneDifferencePuzzles.findFirst({
    where: { puzzleId },
    columns: { puzzleId: true, sceneKey: true },
    with: { differences: { columns: { differenceIndex: true } } },
  });
  if (!puzzle) {
    throw new Error(`Scene difference puzzle not found: ${puzzleId}`);
  }
  if (!getScene(puzzle.sceneKey)) {
    throw new Error(`Unknown scene difference scene: ${puzzle.sceneKey}`);
  }
  return payloadSchema.parse({
    puzzleId: puzzle.puzzleId,
    sceneKey: puzzle.sceneKey,
    differenceCount: puzzle.differences.length,
  });
}
