import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-z2io1",
  title: "Daily 2027-07-23",
  difficulty: 3,
  sourceNote: "Lichess puzzle z2iO1",
  daily: "2027-07-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2q1kb1r/p3nppp/8/4p1B1/8/2Q5/PPP2PPP/2KR4 w k - 0 1",
} satisfies ContentFile;
