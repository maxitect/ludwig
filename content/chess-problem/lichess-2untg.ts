import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2untg",
  title: "Daily 2027-07-18",
  difficulty: 3,
  sourceNote: "Lichess puzzle 2UnTg",
  daily: "2027-07-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/5r2/p5p1/1p2pq2/7Q/P7/1P6/K6R w - - 0 1",
} satisfies ContentFile;
