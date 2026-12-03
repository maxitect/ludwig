import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zfwcj",
  title: "Daily 2027-02-11",
  difficulty: 1,
  sourceNote: "Lichess puzzle zFWcj",
  daily: "2027-02-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qnr2/pppnk3/3p1b1p/3Pp2B/1PP1P1Q1/P1N1P3/6P1/R3K2R w KQ - 0 1",
} satisfies ContentFile;
