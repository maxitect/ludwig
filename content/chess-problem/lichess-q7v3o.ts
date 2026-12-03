import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q7v3o",
  title: "Daily 2027-04-26",
  difficulty: 5,
  sourceNote: "Lichess puzzle Q7V3O",
  daily: "2027-04-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4k2/pp3p1Q/2pq1Pn1/4p1P1/8/3P4/PP6/2K4R w - - 0 1",
} satisfies ContentFile;
