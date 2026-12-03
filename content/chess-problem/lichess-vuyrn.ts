import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vuyrn",
  title: "Daily 2027-03-12",
  difficulty: 5,
  sourceNote: "Lichess puzzle VuYrn",
  daily: "2027-03-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/1R6/1n6/5N1p/4B2P/4P3/1r6/6K1 w - - 0 1",
} satisfies ContentFile;
