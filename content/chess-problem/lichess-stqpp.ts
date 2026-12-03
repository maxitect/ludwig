import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-stqpp",
  title: "Daily 2027-09-14",
  difficulty: 1,
  sourceNote: "Lichess puzzle StqpP",
  daily: "2027-09-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4r2r/pp4k1/3q4/5QP1/1PB1p3/P3b3/4KP2/8 w - - 0 1",
} satisfies ContentFile;
