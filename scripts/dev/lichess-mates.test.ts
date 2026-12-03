import { describe, expect, it } from "vitest";
import { convertRow, flipFen, parseRow } from "./lichess-mates";

describe("convertRow", () => {
  it("keeps the position when White mates", () => {
    const row = parseRow(
      "wm001,6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1,g8h8 a1a8,1000,75,90,100,mate mateIn1 short,https://lichess.org/AbCdEfGh#2",
    );
    expect(convertRow(row)).toEqual({
      id: "wm001",
      gameId: "AbCdEfGh",
      rating: 1000,
      popularity: 90,
      plays: 100,
      fen: "7k/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
      mateIn: 1,
      key: "a1a8",
    });
  });

  it("flips colours when Black mates", () => {
    const row = parseRow(
      "bm001,r5k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1,g1h1 a8a1,1000,75,90,100,mate mateIn1 short,https://lichess.org/AbCdEfGh/black#2",
    );
    expect(convertRow(row)).toMatchObject({
      fen: "7k/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
      mateIn: 1,
      key: "a1a8",
    });
  });

  it("reads a mate in 2 from a four-move line", () => {
    const row = parseRow(
      "m2001,6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1,g8h8 a1a7 h7h6 a7a8,1000,75,90,100,mate mateIn2,https://lichess.org/AbCdEfGh#2",
    );
    expect(convertRow(row)).toMatchObject({ mateIn: 2, key: "a1a7" });
  });

  it("skips rows that are not mate in 1 or 2", () => {
    const row = parseRow(
      "x0001,6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1,g8h8 a1a8,1000,75,90,100,advantage,https://lichess.org/game/x",
    );
    expect(convertRow(row)).toBeNull();
  });
});

describe("flipFen", () => {
  it("mirrors ranks, swaps case and rights, and mirrors en passant", () => {
    expect(
      flipFen("rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b Kq e3 0 3"),
    ).toBe("rnbqkbnr/pppp1ppp/8/3Pp3/8/8/PPP1PPPP/RNBQKBNR w Qk e6 0 1");
  });
});
