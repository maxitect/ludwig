import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kvtky",
  title: "Daily 2027-09-11",
  difficulty: 3,
  sourceNote: "Lichess puzzle KVtKy",
  daily: "2027-09-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r4/R7/1k6/1N1b4/PK4p1/8/8/8 w - - 0 1",
} satisfies ContentFile;
