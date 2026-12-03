import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qndyx",
  title: "Daily 2027-01-30",
  difficulty: 4,
  sourceNote: "Lichess puzzle qNDYX",
  daily: "2027-01-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/8/R7/1P1pkppp/8/4KPP1/Pr6/8 w - - 0 1",
} satisfies ContentFile;
