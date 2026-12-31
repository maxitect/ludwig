import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import kept from "./fixtures/deep-retro-kept.json";
import { gameEndsAt } from "./fixtures/replay";
import { distance, findGame, isStart } from "./game-finder";
import { fromFen } from "./retro-board";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";

const after = (moves: string) => {
  const chess = new Chess();
  for (const lan of moves.split(" ")) chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4) });
  return chess.fen();
};

describe("the game finder", () => {
  it("knows the start", () => {
    expect(isStart(fromFen(START))).toBe(true);
    expect(distance(fromFen(START).cells)).toBe(0);
  });

  it("finds a game to an opening position", () => {
    const fen = after("e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 f6e4 g5f7");
    const result = findGame(fen, { positions: 20_000 });
    expect(result.found).toBe(true);
    if (result.found) expect(() => gameEndsAt(result.moves, fen)).not.toThrow();
  });

  it("ends the game with the move asked for", () => {
    const { fen, moves } = kept[0];
    const result = findGame(fen, {
      positions: 50_000,
      last: (move) => move.to === 28 && move.from === 36,
    });
    expect(result.found).toBe(true);
    if (result.found) expect(result.moves.at(-1)).toBe(moves.split(" ").at(-1));
  });

  it("fails, and gives no game, for a position that cannot be reached", () => {
    // Nine white pawns' worth of queens: a second queen with all eight pawns at home.
    const fen = "4k3/8/8/8/8/8/PPPPPPPP/QQ2K3 w - - 0 1";
    const result = findGame(fen, { positions: 500 });
    expect(result.found).toBe(false);
    expect(result).not.toHaveProperty("moves");
  });

  it("refuses a game that ends somewhere else", () => {
    expect(() => gameEndsAt(["e2e4"], START)).toThrow(/ends at/);
  });
});
