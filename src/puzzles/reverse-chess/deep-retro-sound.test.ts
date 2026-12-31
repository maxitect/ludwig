import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { checkGame, emptyTally } from "./fixtures/replay";

/** Lichess open database, October 2026 (CC0): moves only. Written by `scripts/dev/deep-retro-games.ts`. */
const games = readFileSync(
  new URL("./fixtures/t216-games.txt", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((line) => line.split(" "));

it("every rule accepts the true prior position at every ply of 1,000 real games", () => {
  const tally = emptyTally();
  for (const game of games) {
    checkGame(game, tally, { stepEvery: 23, historyEvery: 61 });
  }
  expect(tally.games).toBeGreaterThanOrEqual(1000);
  expect(tally.plies).toBeGreaterThan(60_000);
  expect(tally.rejections.slice(0, 5)).toEqual([]);
}, 120_000);
