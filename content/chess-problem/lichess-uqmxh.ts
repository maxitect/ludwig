import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uqmxh",
  title: "Daily 2027-06-01",
  difficulty: 1,
  sourceNote: "Lichess puzzle UqmXh",
  daily: "2027-06-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2kr1b1r/p2nqppp/1p6/1Bpp3n/5B2/2P2P2/P2N1P1P/1R1Q1RK1 w - - 0 1",
} satisfies ContentFile;
