import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-j0ppa",
  title: "Daily 2027-05-12",
  difficulty: 1,
  sourceNote: "Lichess puzzle j0ppA",
  daily: "2027-05-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2kr4/pp3R1p/3q2p1/8/4Q3/7P/P5P1/3r1B1K w - - 0 1",
} satisfies ContentFile;
