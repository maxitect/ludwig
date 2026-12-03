import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-clyuw",
  title: "Daily 2027-08-15",
  difficulty: 1,
  sourceNote: "Lichess puzzle ClyUW",
  daily: "2027-08-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1bq1k1r/ppp3pp/2n2n2/2b1pPBQ/2B5/3P4/PPP2PPP/R3K1NR w KQ - 0 1",
} satisfies ContentFile;
