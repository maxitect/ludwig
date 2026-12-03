import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xksmk",
  title: "Daily 2027-05-11",
  difficulty: 5,
  sourceNote: "Lichess puzzle xKsmk",
  daily: "2027-05-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1k1rbb1r/pP6/1p3q2/3np3/4P3/3B1Ppp/P1QN2P1/2R1R1K1 w - - 0 1",
} satisfies ContentFile;
