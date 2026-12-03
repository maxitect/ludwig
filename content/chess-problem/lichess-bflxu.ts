import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-bflxu",
  title: "Daily 2027-03-04",
  difficulty: 2,
  sourceNote: "Lichess puzzle BfLxU",
  daily: "2027-03-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/2p5/1p3p2/6pp/rP4k1/4P1P1/6KP/5R2 w - - 0 1",
} satisfies ContentFile;
