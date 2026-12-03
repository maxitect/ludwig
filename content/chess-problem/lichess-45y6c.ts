import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-45y6c",
  title: "Daily 2027-06-22",
  difficulty: 2,
  sourceNote: "Lichess puzzle 45y6C",
  daily: "2027-06-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5r2/pbp2r1k/1p1pn3/6R1/2PP4/PNP1PpP1/2K5/R7 w - - 0 1",
} satisfies ContentFile;
