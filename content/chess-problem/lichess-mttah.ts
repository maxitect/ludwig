import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mttah",
  title: "Daily 2027-07-27",
  difficulty: 2,
  sourceNote: "Lichess puzzle MTTAh",
  daily: "2027-07-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4nrk/pp1n4/1b1N1pP1/3pp2P/1P6/P2P1N1b/2P1B1R1/5R1K w - - 0 1",
} satisfies ContentFile;
