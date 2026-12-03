import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-txg7v",
  title: "Daily 2027-03-31",
  difficulty: 4,
  sourceNote: "Lichess puzzle TxG7v",
  daily: "2027-03-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/p1k2r1p/2P1R3/1p6/4P1n1/2B5/P3p3/7K w - - 0 1",
} satisfies ContentFile;
