import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "teatime-caller",
  title: "Teatime Caller",
  difficulty: 4,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-11T00:00:00Z"),
  workings:
    "1. c3 h5 2. a3 c6 3. f3 b5 4. f4 f5 5. Qb3 Qb6 6. h4 Qf2+ 7. Kd1 Qxf1+ 8. Kc2 Qd1+ 9. Kd3 Qc2+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnb1kbnr/p2pp1p1/2p5/1p3p1p/5P1P/PQPK4/1PqPP1P1/RNB3NR w kq - 0 10",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 1,
      toFile: "c",
      toRank: 2,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "White's king on d3 is in check from the queen on c2, which has just come from d1, the only open line to c2. What is left to settle is whether it took something on c2.",
    "White has all eight pawns, so none was ever promoted: every other White piece is one it began with. It took no pawn there, which would make nine. The queen is on b3 and both rooks and knights are on the board, so only a bishop is left.",
    "The bishop on c1 is shut in behind b2 and d2. The other began on f1, shut in behind e2 and g2, so it never left: it is gone because it was taken there. No bishop was on c2, so the queen took nothing.",
  ],
} satisfies ContentFile;
