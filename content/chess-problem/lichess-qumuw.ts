import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qumuw",
  title: "Daily 2027-10-02",
  difficulty: 4,
  sourceNote: "Lichess puzzle QumUw",
  daily: "2027-10-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1k5r/R4Qp1/1Bq4p/3pP3/1bp5/5PP1/1p4KP/8 w - - 0 1",
} satisfies ContentFile;
