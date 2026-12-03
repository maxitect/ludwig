import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-9hhc1",
  title: "Daily 2027-07-30",
  difficulty: 5,
  sourceNote: "Lichess puzzle 9hHC1",
  daily: "2027-07-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r1k/4n2q/n3p2Q/p5R1/2pp2P1/Pp3pK1/1P3R2/8 w - - 0 1",
} satisfies ContentFile;
