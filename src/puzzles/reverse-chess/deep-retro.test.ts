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
