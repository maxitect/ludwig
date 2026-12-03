import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fwiij",
  title: "Daily 2027-07-25",
  difficulty: 5,
  sourceNote: "Lichess puzzle FWIIJ",
  daily: "2027-07-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr3r/Q1q2Rp1/Np5p/p2np3/P7/4P2P/6PK/2q5 w - - 0 1",
} satisfies ContentFile;
