import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ra8i9",
  title: "Daily 2027-01-20",
  difficulty: 4,
  sourceNote: "Lichess puzzle rA8I9",
  daily: "2027-01-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/6pp/R7/P3ppk1/8/rb2KPP1/4B2P/8 w - - 0 1",
} satisfies ContentFile;
