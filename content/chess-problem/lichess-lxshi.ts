import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-lxshi",
  title: "Daily 2027-09-05",
  difficulty: 2,
  sourceNote: "Lichess puzzle LXsHI",
  daily: "2027-09-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4rrk1/pp1RQNbp/4p3/3pP3/3P4/1q6/5PPP/5RK1 w - - 0 1",
} satisfies ContentFile;
