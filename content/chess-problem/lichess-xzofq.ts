import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xzofq",
  title: "Daily 2027-05-04",
  difficulty: 3,
  sourceNote: "Lichess puzzle XZofq",
  daily: "2027-05-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/ppq4r/2pb3Q/3p4/3Pp2B/2P1P3/PP4P1/5R1K w - - 0 1",
} satisfies ContentFile;
