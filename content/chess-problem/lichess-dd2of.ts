import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dd2of",
  title: "Daily 2027-07-09",
  difficulty: 4,
  sourceNote: "Lichess puzzle dD2of",
  daily: "2027-07-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/R7/3b1BpN/1ppn4/3p1P2/1P4P1/2r4P/6K1 w - - 0 1",
} satisfies ContentFile;
