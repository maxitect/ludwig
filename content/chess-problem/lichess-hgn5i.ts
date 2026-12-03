import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hgn5i",
  title: "Daily 2027-09-13",
  difficulty: 5,
  sourceNote: "Lichess puzzle HgN5I",
  daily: "2027-09-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/R7/2Bp2kp/3P1pp1/2b1n3/7P/5BPK/1r6 w - - 0 1",
} satisfies ContentFile;
