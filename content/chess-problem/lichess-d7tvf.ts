import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-d7tvf",
  title: "Daily 2027-08-16",
  difficulty: 2,
  sourceNote: "Lichess puzzle D7tvF",
  daily: "2027-08-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/3N1Qpk/4p2p/q7/8/6PP/2r3PK/8 w - - 0 1",
} satisfies ContentFile;
