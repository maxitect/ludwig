import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "morning-paper",
  title: "Morning Paper",
  difficulty: 3,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-01T00:00:00Z"),
  workings:
    "1. b4 b5 2. d4 h6 3. e3 Bb7 4. h4 f5 5. f4 g5 6. d5 h5 7. hxg5 e5 8. Qxh5+ Ke7 9. Ba3 c6 10. Ne2 Qe8 11. d6+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rn2qbnr/pb1pk3/2pP4/1p2ppPQ/1P3P2/B3P3/P1P1N1P1/RN2KB1R b KQ - 0 11",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 5,
      toFile: "d",
      toRank: 6,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "Black's king on e7 is in check from the pawn on d6, so it has just arrived: pushed from d5, or capturing from c5, perhaps en passant.",
    "White's eight pawns now stand on a, b, c, d, e, f and twice on g, with none on the h-file. So one of them, the pawn on g5, has already captured once.",
    "Had the pawn on d6 just come from c5, there would have been two pawns on the c-file and none on the d-file: a second capture. Taking on d6, en passant or not, would make a third.",
    "Black has 14 men, so White can only ever have captured two. The pawn on d6 took nothing: it was pushed from d5.",
  ],
} satisfies ContentFile;
