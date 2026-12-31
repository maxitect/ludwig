import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "second-post",
  title: "Second Post",
  difficulty: 3,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-01T00:00:00Z"),
  workings:
    "1. g4 g6 2. a3 d5 3. h4 b6 4. b4 e5 5. h5 Bd6 6. Bh3 f6 7. g5 c6 8. Bd7+ Kf7 9. Be6+ Kf8 10. e3 b5 11. hxg6 Bb7 12. g7+ Ke7 13. gxf6+ Ke8 14. Rh2 Be7 15. Bf7+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rn1qk1nr/pb2bBPp/2p2P2/1p1pp3/1P6/P3P3/2PP1P1R/RNBQK1N1 b Q - 0 15",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 6,
      toFile: "f",
      toRank: 7,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "Black's king on e8 is in check from the bishop on f7, so that bishop has just arrived, from e6, g6 or h5. From g6 or h5 it was aimed at e8 already, so it could only have come from there by taking whatever stood in the way on f7.",
    "White still has all eight pawns, which began on eight different files. Two now share the f-file, on f2 and f6, and none is left on the h-file. That takes at least two captures.",
    "Black has 14 men on the board, so only two have ever been taken, and White's pawns account for both. So the bishop on f7 took nothing: it came from e6.",
  ],
} satisfies ContentFile;
