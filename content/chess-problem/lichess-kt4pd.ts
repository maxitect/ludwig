import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kt4pd",
  title: "Daily 2027-03-11",
  difficulty: 4,
  sourceNote: "Lichess puzzle Kt4pD",
  daily: "2027-03-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5k1/2Q3pp/p3p3/1p1bPp1B/4p3/8/PPR3Pq/4K3 w - - 0 1",
} satisfies ContentFile;
