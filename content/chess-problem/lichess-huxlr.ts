import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-huxlr",
  title: "Daily 2027-06-06",
  difficulty: 1,
  sourceNote: "Lichess puzzle huxlr",
  daily: "2027-06-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "7k/5Rrp/8/1q3p2/2p1p2P/4P3/1B1K1PP1/8 w - - 0 1",
} satisfies ContentFile;
