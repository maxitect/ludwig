import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-9jeed",
  title: "Daily 2027-09-01",
  difficulty: 3,
  sourceNote: "Lichess puzzle 9Jeed",
  daily: "2027-09-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/2p2pk1/8/2r2PP1/4B2P/1b6/5K2/R1q5 w - - 0 1",
} satisfies ContentFile;
