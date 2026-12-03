import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jm17z",
  title: "Daily 2027-01-13",
  difficulty: 2,
  sourceNote: "Lichess puzzle jm17z",
  daily: "2027-01-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1r6/1rp3p1/4Q2p/P1k1P1b1/8/3P4/6PP/q4R1K w - - 0 1",
} satisfies ContentFile;
