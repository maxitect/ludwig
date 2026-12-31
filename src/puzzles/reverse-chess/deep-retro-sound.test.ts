import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkGame, emptyTally } from "./fixtures/replay";

/** Lichess open database, October 2026 (CC0): moves only. Written by `scripts/dev/deep-retro-games.ts`. */
const games = readFileSync(
  new URL("./fixtures/t216-games.txt", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((line) => line.split(" "));

/** Split so that no one test nears its timeout on a busy machine. */
const BATCH = 250;
const batches = Array.from(
  { length: Math.ceil(games.length / BATCH) },
  (_, i) => i * BATCH,
);

describe("every rule accepts the true prior position at every ply of 1,000 real games", () => {
  const tally = emptyTally();

  it.each(batches)(
    "games from %i",
    (from) => {
      for (const game of games.slice(from, from + BATCH)) {
        checkGame(game, tally, { stepEvery: 23, historyEvery: 61 });
      }
      expect(tally.rejections.slice(0, 5)).toEqual([]);
    },
    120_000,
  );

  it("covered them all", () => {
    expect(tally.games).toBeGreaterThanOrEqual(1000);
    expect(tally.plies).toBeGreaterThan(60_000);
  });
});
