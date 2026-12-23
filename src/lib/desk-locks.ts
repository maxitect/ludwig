/**
 * Whether a shut drawer opens for a player, and what it says while it is shut. A pure function of the lock's content
 * and the player's solves, so unlock state is derived each time the Desk is read and never stored (SPEC §6.3.1).
 */

import { JAM_PULLS } from "@/config/desk-fastening";
import type { deskLocks, puzzles, puzzleTypes } from "@/db/schema";

type Named = Pick<typeof puzzles.$inferSelect, "id" | "title">;

export type DeskLock = Pick<typeof deskLocks.$inferSelect, "place" | "fastening" | "hint" | "solveThreshold"> & {
  puzzles: Named[];
  types: Pick<typeof puzzleTypes.$inferSelect, "key" | "name">[];
  keys: Named[];
};

export type DeskProgress = {
  /** Every puzzle the player has solved. */
  solved: ReadonlySet<string>;
  /** Listed, curated puzzles the player has not solved yet, by type: a type with none left is complete. */
  unsolvedByType: ReadonlyMap<string, number>;
};

export function isUnlocked(lock: DeskLock, progress: DeskProgress) {
  return (
    (lock.solveThreshold === null || progress.solved.size >= lock.solveThreshold) &&
    lock.puzzles.every(({ id }) => progress.solved.has(id)) &&
    lock.keys.every(({ id }) => progress.solved.has(id)) &&
    lock.types.every(({ key }) => (progress.unsolvedByType.get(key) ?? 0) === 0)
  );
}

const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** What a shut drawer says: the content's hint when it gives one, otherwise what opens it, with the player's count. */
export function lockMessage(lock: DeskLock, progress: DeskProgress) {
  if (lock.hint) return lock.hint;
  if (lock.fastening === "jam") return JAM_PULLS[0];
  const parts: string[] = [];
  if (lock.solveThreshold !== null) {
    parts.push(`${lock.solveThreshold} solves (you have ${Math.min(progress.solved.size, lock.solveThreshold)})`);
  }
  if (lock.puzzles.length) parts.push(`solving ${list(lock.puzzles.map(({ title }) => title))}`);
  if (lock.types.length) parts.push(`every ${list(lock.types.map(({ name }) => name))} puzzle solved`);
  if (lock.keys.length) parts.push(lock.keys.length === 1 ? "a key hidden on the desk" : `${lock.keys.length} keys hidden on the desk`);
  return `Opens with ${list(parts)}.`;
}
