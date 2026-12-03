import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cujob",
  title: "Daily 2027-05-31",
  difficulty: 5,
  sourceNote: "Lichess puzzle CUjoB",
  daily: "2027-05-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "7r/6pr/2pkp3/2Np4/pP1P4/P1P4P/6K1/5R2 w - - 0 1",
} satisfies ContentFile;
