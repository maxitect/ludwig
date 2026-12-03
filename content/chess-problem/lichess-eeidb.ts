import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-eeidb",
  title: "Daily 2027-07-12",
  difficulty: 2,
  sourceNote: "Lichess puzzle Eeidb",
  daily: "2027-07-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r4k/p3Q3/1p3p1p/8/6q1/3B4/PKP2P1P/8 w - - 0 1",
} satisfies ContentFile;
