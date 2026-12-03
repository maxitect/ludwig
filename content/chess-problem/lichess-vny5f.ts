import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vny5f",
  title: "Daily 2027-11-05",
  difficulty: 3,
  sourceNote: "Lichess puzzle vnY5F",
  daily: "2027-11-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "k6r/2R5/p2Q4/3Pp2P/5p2/1q3P2/8/7K w - - 0 1",
} satisfies ContentFile;
