import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "cold-tea",
  title: "Cold Tea",
  difficulty: 4,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-04T00:00:00Z"),
  workings:
    "1. e3 b6 2. f3 g6 3. g3 Bh6 4. a4 a6 5. e4 Bxd2+ 6. Ke2 c5 7. c3 h6 8. g4 a5 9. Ra3 Ra7 10. Kf2 Be1+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "1nbqk1nr/r2ppp2/1p4pp/p1p5/P3P1P1/R1P2P2/1P3K1P/1NBQbBNR w k - 0 11",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 2,
      toFile: "e",
      toRank: 1,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "White's king on f2 is in check from the bishop on e1, which has just come from d2: with all eight Black pawns on the board, it is not a new one. Black has all sixteen men, so no White pawn has ever captured, and each is still on its own file.",
    "White has its queen, both rooks, both knights and both bishops. Anything the bishop took on e1 would be one piece more than that, so it would have to be a promoted pawn.",
    "Only White's d-pawn is missing, and Black's pawn on d7 has never moved. A pawn that cannot capture can never get past it, so nothing was promoted. The bishop took nothing on e1.",
  ],
} satisfies ContentFile;
