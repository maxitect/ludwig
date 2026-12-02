import { describe, expect, it } from "vitest";
import { fromFen } from "./derive";
import { enumerateRetro } from "./engine";
import { generatedPositions } from "./fixtures/generated-spike";
import type { Content } from "./schema";
import { verifyReverseChess } from "./verify";

type Ply = Content["solutionPlies"][number];

const toContent = ({
  fen,
  retro,
}: (typeof generatedPositions)[number]): Content => {
  const position = fromFen(fen);
  return {
    mode: "last_move",
    sideToMove: position.sideToMove,
    whiteKingside: position.whiteKingside,
    whiteQueenside: position.whiteQueenside,
    blackKingside: position.blackKingside,
    blackQueenside: position.blackQueenside,
    enPassantFile: position.enPassantFile,
    halfmove: position.halfmove,
    fullmove: position.fullmove,
    pieces: position.pieces,
    solutionPlies: [
      {
        fromFile: retro.from[0] as Ply["fromFile"],
        fromRank: Number(retro.from[1]),
        toFile: retro.to[0] as Ply["toFile"],
        toRank: Number(retro.to[1]),
        unpromote: false,
        special: "none",
      },
    ],
  };
};

describe("T212 generated Mode A positions", () => {
  it("lists twenty distinct positions", () => {
    expect(generatedPositions).toHaveLength(20);
    expect(new Set(generatedPositions.map((p) => p.fen)).size).toBe(20);
  });

  it.each(generatedPositions.map((p) => [p.san, p] as const))(
    "has exactly one last move, %s, by the verifier",
    (_san, position) => {
      expect(enumerateRetro(position.fen)).toHaveLength(1);
      expect(() => verifyReverseChess(toContent(position))).not.toThrow();
    },
  );
});
