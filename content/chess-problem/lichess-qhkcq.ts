import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qhkcq",
  title: "Daily 2027-11-30",
  difficulty: 3,
  sourceNote: "Lichess puzzle QhkCq",
  daily: "2027-11-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3QR3/5pkp/p5p1/8/5qP1/1p5P/2r2PK1/8 w - - 0 1",
} satisfies ContentFile;
