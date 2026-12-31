import type { ContentMeta } from "../../../../../../scripts/content-files";
import type { ContentFile } from "../../../schema";

export const meta = {
  slug: "dev-two-knights",
  title: "Two Knights",
  difficulty: 5,
  publishedAt: new Date("2026-01-05T00:00:00Z"),
  workings:
    "1. Na3 Nf6 2. Nc4 Nd5 3. Na5 Nb6 4. Nc6 bxc6 5. Nh3 Nd5 6. Ng1 Nb6 7. Nh3 Nd5 8. Nf4 Na6 9. Nxd5 cxd5",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1bqkb1r/p1pppppp/n7/3p4/8/8/PPPPPPPP/R1BQKB1R w KQkq - 0 10",
  solutionPlies: [
    {
      fromFile: "c",
      fromRank: 6,
      toFile: "d",
      toRank: 5,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
  proofSteps: [
    "White's eight pawns, king and rooks have never moved, and the pawns shut in the bishops and the queen. Both knights are gone.",
    "So nothing now on the board can have made White's last move. Black's last move must have taken the piece that did: a knight.",
    "Black's pawn on d5 began on b7, the only empty start square. Reaching the d-file took two captures, one for each knight.",
    "With c7 and e7 still at home, it went from b7 by c6 to d5. The last move was cxd5, taking a knight.",
  ],
} satisfies ContentFile;
