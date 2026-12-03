import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-d7yae",
  title: "Daily 2027-01-24",
  difficulty: 3,
  sourceNote: "Lichess puzzle d7yAE",
  daily: "2027-01-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r7/3p1p1k/b1p2P1r/p6Q/8/8/2q3BP/6RK w - - 0 1",
} satisfies ContentFile;
