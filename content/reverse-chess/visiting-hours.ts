import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "visiting-hours",
  title: "Visiting Hours",
  difficulty: 5,
  sourceNote:
    "Original position, composed by the Ludwig authors with its proof game.",
  publishedAt: new Date("2027-01-18T00:00:00Z"),
  workings:
    "1. Nf3 e6 2. Nd4 Qh4 3. Nb3 Qxh2 4. Nd4 Qxh1 5. Nb3 Qxg2 6. Nd4 Qxf1+ 7. Kxf1 Nc6 8. Kg2 Nxd4 9. Kg3 Nxc2 10. Kg4 Nxa1 11. d4 Nb3 12. d5 Nd4 13. Na3 Nxe2 14. Nc4 Nc3 15. Nb6 Nxa2 16. Nxc8 Nc3 17. Nb6 Nxd1 18. Nxa8 Nxb2 19. Nb6 Nd1 20. Nc8 Nxf2+ 21. Kg5 g6 22. d6 Be7+ 23. dxe7 Nd3 24. Bb2 Nb4 25. Bxh8 Nf6 26. Bg7 Nc6 27. Kxf6 Nd8 28. exd8=Q+",
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2NQk3/pppp1pBp/4pKp1/8/8/8/8/8 b - - 0 28",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 7,
      toFile: "d",
      toRank: 8,
      uncapture: "knight",
      unpromote: true,
      special: "none",
    },
  ],
  proofSteps: [
    "Black's king on e8 is in check from the queen on d8, so White has just given that check. Nothing stands between them, so no other piece uncovered it. The queen did not move to d8 either: the only open line there is from e7, and on e7 it would already have been checking the king.",
    "So a White pawn has just become a queen on d8. It was not pushed, with a Black pawn on d7, and it did not come from c7, where another stands. It came from e7, taking something on d8.",
    "Suppose it took a queen, rook or bishop. Put that piece back on d8 and the pawn on e7, White to move, and ask what Black did just before. The piece on d8 cannot have just moved: c7, c8, d7, e7 and e8, the squares around it, are all occupied.",
    "Nor did a Black pawn move: those on rank 7 have never left it, and every square that the pawns on e6 and g6 could have come from is occupied. So Black's king moved, and it can only have come from f8.",
    "On f8 the king would have been in check twice, from the pawn on e7 and the bishop on g7. Both stand next to f8, so neither check was uncovered by something moving out of the way. The pawn and the bishop would both have had to arrive in one turn, and only one can. The king was never on f8 like that.",
    "So the pawn did not take a queen, rook or bishop, and a pawn never stands on rank 8 to be taken. It took a knight, which could have jumped in from c6: exd8=Q.",
  ],
} satisfies ContentFile;
