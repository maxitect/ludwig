import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-edmfy",
  title: "Daily 2027-11-21",
  difficulty: 4,
  sourceNote: "Lichess puzzle eDMfy",
  daily: "2027-11-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2kr3/pp1b1p1p/3Q1p2/6R1/8/8/PPq2PPP/4R1K1 w - - 0 1",
} satisfies ContentFile;
