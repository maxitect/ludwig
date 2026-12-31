import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "house-call",
  title: "House Call",
  difficulty: 5,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-04T00:00:00Z"),
  workings:
    "1. e4 b6 2. a4 c5 3. f3 a5 4. g4 c4 5. h3 c3 6. g5 e5 7. Be2 Nf6 8. Bd3 b5 9. axb5 cxd2+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnbqkb1r/3p1ppp/5n2/pP2p1P1/4P3/3B1P1P/1PPp4/RNBQK1NR w KQkq - 0 10",
  solutionPlies: [
    {
      fromFile: "c",
      fromRank: 3,
      toFile: "d",
      toRank: 2,
      uncapture: "pawn",
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "White's king on e1 is in check from the pawn on d2. It cannot have been pushed, with White's bishop on d3, so it has just captured on d2, coming from c3 or e3.",
    "From e3, Black would have had two pawns on the e-file, so one had captured already. Put the man taken on d2 back and White has all sixteen, so nothing had been taken. It came from c3.",
    "White's pawns on b2 and c2 have never moved. The one on b5 needed one capture to get there from a2, and at least two from any other file. Black is missing only one man, so it is the a-pawn, and no other White pawn has captured.",
    "A queen, rook, bishop or knight taken on d2 would be one more than White began with, so it would be the missing d-pawn, promoted. Black's pawn on d7 has never moved, and the d-pawn could not get past it without capturing. So the pawn took a pawn: cxd2.",
  ],
} satisfies ContentFile;
