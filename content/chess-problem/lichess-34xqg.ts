import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-34xqg",
  title: "Daily 2027-09-25",
  difficulty: 2,
  sourceNote: "Lichess puzzle 34xQG",
  daily: "2027-09-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2r1bk1/1bq3p1/p3p1Qp/1p5N/3n4/5N2/PPP2PPP/R4RK1 w - - 0 1",
} satisfies ContentFile;
