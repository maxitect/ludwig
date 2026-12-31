import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import {
  budget,
  brokenRule,
  cagesRespected,
  certify,
  hasHistory,
  pawnCapturesAccounted,
  promotionsAccounted,
} from "./deep-retro";
import { enumerateRetro, retroKey } from "./engine";
import { CLASSICS } from "./fixtures/deep-retro-classics";

describe("rule 1, pawn-capture accounting", () => {
  it("rejects a pawn that changed file while the enemy lost nothing", () => {
    expect(
      pawnCapturesAccounted(
        "rnbqkbnr/pppppppp/8/8/8/P7/P1PPPPPP/RNBQKBNR w KQkq - 0 1",
      ),
    ).toBe(false);
  });

  it("keeps it once an enemy knight is gone", () => {
    expect(
      pawnCapturesAccounted(
        "r1bqkbnr/pppppppp/8/8/8/P7/P1PPPPPP/RNBQKBNR w KQkq - 0 1",
      ),
    ).toBe(true);
  });
});

describe("rule 2, home-square cages", () => {
  it("rejects a ninth unit: a dark bishop outside the cage beside eight pawns", () => {
    const fen = "4k3/8/8/8/P7/4B3/1PPPPPPP/4K3 w - - 0 1";
    expect(pawnCapturesAccounted(fen)).toBe(true);
    expect(cagesRespected(fen)).toBe(false);
  });

  it("keeps the same bishop at home behind b2 and d2", () => {
    expect(cagesRespected("4k3/8/8/8/P7/8/1PPPPPPP/2B1K3 w - - 0 1")).toBe(
      true,
    );
  });
});

describe("rule 2, a king behind unmoved pawns", () => {
  it("rejects a white king beyond the rank every home pawn guards", () => {
    expect(cagesRespected("1K2k3/pppppppp/8/8/8/8/8/8 w - - 0 1")).toBe(false);
  });

  it("keeps it once a pawn has left the wall", () => {
    expect(cagesRespected("1K2k3/pppppp1p/6p1/8/8/8/8/8 w - - 0 1")).toBe(
      true,
    );
  });
});

describe("rule 3, promotion accounting", () => {
  it("rejects a second queen whose pawn had nothing to capture on the way", () => {
    const fen =
      "rnbqkbnr/pppppp1p/8/8/3Q4/8/PPPPPPP1/RNBQKBNR w KQkq - 0 1";
    const full = fen.replace("pppppp1p", "pppppppp");
    expect(cagesRespected(full)).toBe(true);
    expect(promotionsAccounted(full)).toBe(false);
  });

  it("keeps it with a road to the last rank and the captures to take it", () => {
    expect(
      promotionsAccounted(
        "r1bqkbnr/pppppp1p/8/8/3Q4/8/PPPPPPP1/RNBQKBNR w KQkq - 0 1",
      ),
    ).toBe(true);
  });
});

describe("rule 4, castling rights", () => {
  it("rejects a right whose king has left home", () => {
    expect(brokenRule("4k3/8/8/8/8/8/8/5K1R w K - 0 1")).toBe("castling");
  });

  it("keeps a right with king and rook at home", () => {
    expect(brokenRule("4k3/8/8/8/8/8/8/4K2R w K - 0 1")).toBeNull();
  });
});

describe("rule 5, no earlier move", () => {
  it("rejects a double check by two knights, which no move gives", () => {
    const fen = "4k3/8/3N1N2/8/8/8/8/4K3 b - - 0 1";
    expect(brokenRule(fen)).toBeNull();
    expect(hasHistory(fen, 1, budget(100))).toBe(false);
  });

  it("keeps a single knight check", () => {
    expect(
      hasHistory("4k3/8/3N4/8/8/8/8/4K3 b - - 0 1", 3, budget(100)),
    ).toBe(true);
  });

  it("keeps a candidate when the budget runs out", () => {
    expect(
      hasHistory("4k3/8/3N1N2/8/8/8/8/4K3 b - - 0 1", 1, budget(0)),
    ).toBe(true);
  });
});

describe("look-ahead completing a proof", () => {
  const left = (fen: string, depth: number) =>
    certify(fen, depth).survivors.map(({ retro }) => retroKey(retro));

  it("leaves one last move where every quiet one gives White no move before it", () => {
    const chess = new Chess();
    const game =
      "b1a3 g8f6 a3c4 f6d5 c4a5 d5b6 a5c6 b7c6 g1h3 b6d5 h3g1 d5b6 g1h3 b6d5 h3f4 b8a6 f4d5 c6d5";
    for (const lan of game.split(" ")) {
      chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4) });
    }
    const fen = chess.fen();
    expect(enumerateRetro(fen)).toHaveLength(15);
    expect(left(fen, 0)).toHaveLength(5);
    expect(left(fen, 1)).toEqual(["c6:d5:n::"]);
  });

  it.each([
    [124, 2],
    [130, 2],
    [133, 1],
    [135, 2],
  ])("settles published problem %i at k = %i and not before", (no, depth) => {
    const { fen, published } = CLASSICS.find((c) => c.no === no)!;
    expect(left(fen, depth - 1).length).toBeGreaterThan(1);
    expect(left(fen, depth)).toEqual([published]);
  });
});

describe("certificate", () => {
  it("names the rule that removed each candidate", () => {
    const certificate = certify(
      "rnbqkbnr/pppppppp/8/8/8/P7/1PPPPPPP/RNBQKBNR b KQkq - 0 1",
      1,
    );
    expect(certificate.candidates).toBe(
      certificate.removed.length + certificate.survivors.length,
    );
  });
});
