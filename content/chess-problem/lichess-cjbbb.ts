import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cjbbb",
  title: "Daily 2027-01-28",
  difficulty: 2,
  sourceNote: "Lichess puzzle CJbBB",
  daily: "2027-01-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5k1/p2n1p2/2p2P2/2bq2NQ/5P2/2p2R2/PP2r2P/R6K w - - 0 1",
} satisfies ContentFile;
