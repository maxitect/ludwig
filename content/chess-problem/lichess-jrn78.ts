import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jrn78",
  title: "Daily 2027-05-28",
  difficulty: 2,
  sourceNote: "Lichess puzzle jRN78",
  daily: "2027-05-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rnb5/pp2q1kB/3Q4/3p4/8/1P6/PK3RPP/4r2n w - - 0 1",
} satisfies ContentFile;
