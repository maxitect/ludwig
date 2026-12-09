import "server-only";
import { getPublishedTypeKey } from "@/lib/data/puzzles";
import { loadSolution } from "@/puzzles/scene-difference/load-solution";
import { findDifferenceAlong } from "@/puzzles/scene-difference/regions";
import type { Ray } from "@/puzzles/scene-difference/schema";

/** The differences of a published scene-difference puzzle, or null for any other puzzle. */
async function loadDifferences(puzzleId: string) {
  if ((await getPublishedTypeKey(puzzleId)) !== "scene-difference") return null;
  return loadSolution(puzzleId);
}

/** The one difference a ray enters first: its index, region and note, or `{ found: null }` for a miss. */
export async function rayTestScene(puzzleId: string, ray: Ray) {
  const differences = await loadDifferences(puzzleId);
  if (!differences) return null;
  return { found: findDifferenceAlong(differences, ray) };
}

/** The regions and notes of the given differences only, so saved finds come back after a reload. */
export async function getFoundDifferences(puzzleId: string, indexes: number[]) {
  const differences = await loadDifferences(puzzleId);
  if (!differences) return null;
  return differences.filter(({ index }) => indexes.includes(index));
}
