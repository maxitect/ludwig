import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "last-orders",
  title: "Last Orders",
  difficulty: 4,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: new Date("2027-01-11T00:00:00Z"),
  workings:
    "1. a4 g5 2. c3 b6 3. g3 d6 4. a5 f6 5. Qa4+ Nc6 6. Qxc6+ Bd7 7. b3 Bg7 8. Qxd7+ Kf8 9. f3 a6 10. h4 c6 11. Qxd8+ Kf7 12. Bh3 e5 13. Qf8+ Kg6 14. Na3 f5 15. Qf7+ Kh6 16. c4 c5 17. Qf6+ Kh5 18. Qh6+ Nxh6 19. g4+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r6r/6bp/pp1p3n/P1p1pppk/2P3PP/NP3P1B/3PP3/R1B1K1NR b KQ - 0 19",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 3,
      toFile: "g",
      toRank: 4,
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "Black's king on h5 is in check from the pawn on g4, which has just arrived. White's own men stand on f3 and h3, so it did not capture: it moved up one square from g3, or two from g2.",
    "White's bishop on h3 is on a light square, so it did not begin on c1. White still has all eight pawns, so it is not a promoted one either: it is the bishop that began on f1.",
    "Had the pawn just left g2, neither e2 nor g2 would ever have moved, and the f1 bishop could never have got out. It is out, on h3. So the pawn on g4 came from g3.",
  ],
} satisfies ContentFile;
