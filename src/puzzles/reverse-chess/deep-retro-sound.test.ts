import { describe, expect, it } from "vitest";
import { sampledGames } from "./fixtures/games";
import { checkGame, emptyTally } from "./fixtures/replay";

describe("every rule accepts the true prior position at every ply of 200 real games", () => {
  const tally = emptyTally();

  it("accepts them", () => {
    for (const game of sampledGames()) checkGame(game, tally, { stepEvery: 23, historyEvery: 61 });
    expect(tally.rejections.slice(0, 5)).toEqual([]);
  }, 120_000);

  it("covered them all", () => {
    expect(tally.games).toBeGreaterThanOrEqual(200);
    expect(tally.plies).toBeGreaterThan(12_000);
  });
});
