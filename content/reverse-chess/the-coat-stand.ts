import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "the-coat-stand",
  title: "The Coat Stand",
  difficulty: 5,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-11T00:00:00Z"),
  workings:
    "1. g4 a5 2. b3 h6 3. f4 e6 4. d3 Qh4+ 5. Kd2 Bb4+ 6. c3 Qe1+ 7. Ke3 Qf2+ 8. Ke4 Qg2+ 9. Ke5 Qxe2+ 10. Kd4 f5 11. cxb4 e5+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnb1k1nr/1ppp2p1/7p/p3pp2/1P1K1PP1/1P1P4/P3q2P/RNBQ1BNR w kq - 0 12",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 6,
      toFile: "e",
      toRank: 5,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "White's king on d4 is in check from the pawn on e5. It was pushed from e6 or from e7, or it has just captured there from d6 or f6.",
    "On d6 or f6 it would share a file with the pawn on d7 or f5, so a black pawn had already captured. But put the man taken on e5 back and White has all sixteen, so nothing had been taken before. The pawn on e5 took nothing: it moved straight.",
    "Had it come from e7, Black's bishop that began on f8 could never have left, with e7 and g7 unmoved. It is gone, so a White piece took it at home. No White pawn could: taking on f8 means coming from e7 or g7.",
    "That bishop is Black's only missing man, so then no White pawn has ever captured. But White has two pawns on the b-file, on b3 and b4. So the pawn on e5 came from e6.",
  ],
} satisfies ContentFile;
