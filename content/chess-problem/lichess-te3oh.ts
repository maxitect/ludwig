import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-te3oh",
  title: "Daily 2027-01-25",
  difficulty: 4,
  sourceNote: "Lichess puzzle tE3OH",
  daily: "2027-01-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1kb/p4p1p/1p4p1/1P4P1/P1Qpq1N1/6P1/5K2/2R5 w - - 0 1",
} satisfies ContentFile;
