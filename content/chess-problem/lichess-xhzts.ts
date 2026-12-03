import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xhzts",
  title: "Daily 2027-07-19",
  difficulty: 4,
  sourceNote: "Lichess puzzle xhztS",
  daily: "2027-07-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5R2/1p5k/1q4p1/4P3/p2nN3/b7/1Pr3PP/1K3R2 w - - 0 1",
} satisfies ContentFile;
