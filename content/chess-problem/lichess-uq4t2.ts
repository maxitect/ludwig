import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uq4t2",
  title: "Daily 2027-06-07",
  difficulty: 2,
  sourceNote: "Lichess puzzle uq4T2",
  daily: "2027-06-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/8/5K1k/8/1p2r3/8/8/6R1 w - - 0 1",
} satisfies ContentFile;
