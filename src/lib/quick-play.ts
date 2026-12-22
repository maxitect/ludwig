/**
 * The quick-play pick (docs/research/quick-play.md section 5.2). A pure function of the kind's candidates
 * and what the player has done, so nothing about it is stored. The random source is a parameter.
 */

import type { puzzles } from "@/db/schema";
import { COLD_START_DIFFICULTY, RESUME_WINDOW_DAYS } from "@/config/quick-play";

export type QuickPlayCandidate = Pick<
  typeof puzzles.$inferSelect,
  "id" | "typeKey" | "slug" | "difficulty" | "volumePosition"
> & {
  volumeSort: number | null;
  dailyDate: string | null;
};

export type UnfinishedAttempt = {
  puzzleId: string;
  /** Epoch milliseconds of the last save, or of the start for a local entry. */
  touchedAt: number;
};

export type QuickPlayInput = {
  candidates: QuickPlayCandidate[];
  solvedIds: ReadonlySet<string>;
  unfinished: UnfinishedAttempt[];
  /** Puzzle ids offered in this sitting, oldest first. */
  offeredIds: readonly string[];
  /** London date, `YYYY-MM-DD`. */
  today: string;
  /** Offer the kind's daily of today before choosing among its types. */
  dailyFirst?: boolean;
  now: number;
  random: () => number;
};

export type QuickPlayResult =
  | { status: "pick"; puzzle: QuickPlayCandidate; resumed: boolean }
  | { status: "finished" };

const DAY_MS = 86_400_000;

function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

const inVolumeOrder = (a: QuickPlayCandidate, b: QuickPlayCandidate) =>
  (a.volumeSort ?? Infinity) - (b.volumeSort ?? Infinity) ||
  (a.volumePosition ?? 0) - (b.volumePosition ?? 0) ||
  a.slug.localeCompare(b.slug);

function pickInType(
  unsolved: QuickPlayCandidate[],
  target: number,
  today: string,
) {
  const todays = unsolved.find(({ dailyDate }) => dailyDate === today);
  if (todays) return todays;
  const curated = unsolved
    .filter(({ dailyDate }) => dailyDate === null)
    .toSorted(
      (a, b) =>
        Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target) ||
        inVolumeOrder(a, b),
    );
  if (curated.length > 0) return curated[0];
  return unsolved.toSorted((a, b) =>
    (b.dailyDate ?? "").localeCompare(a.dailyDate ?? ""),
  )[0];
}

export function pickQuickPlay({
  candidates,
  solvedIds,
  unfinished,
  offeredIds,
  today,
  dailyFirst,
  now,
  random,
}: QuickPlayInput): QuickPlayResult {
  const released = candidates.filter(
    ({ dailyDate }) => dailyDate === null || dailyDate <= today,
  );
  const unsolved = released.filter(({ id }) => !solvedIds.has(id));
  if (unsolved.length === 0) return { status: "finished" };

  const offered = new Set(offeredIds);
  const fresh = unsolved.filter(({ id }) => !offered.has(id));
  const pool = fresh.length > 0 ? fresh : unsolved;

  const byId = new Map(pool.map((puzzle) => [puzzle.id, puzzle]));
  const resumable = unfinished
    .filter(({ touchedAt }) => now - touchedAt <= RESUME_WINDOW_DAYS * DAY_MS)
    .toSorted((a, b) => b.touchedAt - a.touchedAt)
    .flatMap(({ puzzleId }) => byId.get(puzzleId) ?? []);
  if (resumable.length > 0) {
    return { status: "pick", puzzle: resumable[0], resumed: true };
  }

  const todays = dailyFirst ? pool.find(({ dailyDate }) => dailyDate === today) : undefined;
  if (todays) return { status: "pick", puzzle: todays, resumed: false };

  const lastOffered = released.find(({ id }) => id === offeredIds.at(-1));
  const types = [...new Set(pool.map(({ typeKey }) => typeKey))].toSorted();
  const others = types.filter((typeKey) => typeKey !== lastOffered?.typeKey);
  const choices = others.length > 0 ? others : types;
  const typeKey = choices[Math.floor(random() * choices.length)];

  const solvedDifficulties = released
    .filter(({ id }) => solvedIds.has(id))
    .map(({ difficulty }) => difficulty);
  const target =
    solvedDifficulties.length > 0
      ? median(solvedDifficulties)
      : COLD_START_DIFFICULTY;

  const puzzle = pickInType(
    pool.filter((candidate) => candidate.typeKey === typeKey),
    target,
    today,
  );
  return { status: "pick", puzzle, resumed: false };
}
