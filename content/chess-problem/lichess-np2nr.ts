import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-np2nr",
  title: "Daily 2027-10-18",
  difficulty: 5,
  sourceNote: "Lichess puzzle nP2NR",
  daily: "2027-10-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r2/1pp2pk1/p5n1/6N1/PPq2B2/7Q/6PP/b4R1K w - - 0 1",
} satisfies ContentFile;
