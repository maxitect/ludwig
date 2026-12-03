import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-sybuq",
  title: "Daily 2027-09-04",
  difficulty: 1,
  sourceNote: "Lichess puzzle SyBuQ",
  daily: "2027-09-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1bq1r2/pp3ppk/1n2N3/4P3/3P1nQ1/P7/5PPP/R4RK1 w - - 0 1",
} satisfies ContentFile;
