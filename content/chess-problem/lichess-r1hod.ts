import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-r1hod",
  title: "Daily 2027-08-19",
  difficulty: 5,
  sourceNote: "Lichess puzzle r1hOD",
  daily: "2027-08-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3r3/pp3p2/2p5/4BNpk/q3P3/3n4/P4PK1/R4R2 w - - 0 1",
} satisfies ContentFile;
