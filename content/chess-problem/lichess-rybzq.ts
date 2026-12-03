import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rybzq",
  title: "Daily 2027-08-09",
  difficulty: 5,
  sourceNote: "Lichess puzzle Rybzq",
  daily: "2027-08-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qr1k1/5p1p/p1p2P2/8/3b4/2N5/PP1K1PbP/R2Q3R w - - 0 1",
} satisfies ContentFile;
