import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-gp8vh",
  title: "Daily 2027-10-11",
  difficulty: 3,
  sourceNote: "Lichess puzzle gP8Vh",
  daily: "2027-10-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r4k/6pp/4Q3/2r5/p2p4/3q2P1/PP6/K1R5 w - - 0 1",
} satisfies ContentFile;
