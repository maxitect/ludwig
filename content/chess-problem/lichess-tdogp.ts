import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tdogp",
  title: "Daily 2027-06-18",
  difficulty: 3,
  sourceNote: "Lichess puzzle TdogP",
  daily: "2027-06-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4rk1/1p2qpp1/5n1p/p1pPn1N1/2P3NP/3Q4/PPB2PP1/2K4R w - - 0 1",
} satisfies ContentFile;
