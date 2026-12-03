import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-i98le",
  title: "Daily 2027-04-09",
  difficulty: 3,
  sourceNote: "Lichess puzzle I98lE",
  daily: "2027-04-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r1r2/5k2/p5RR/1p3pp1/3pb3/P4NP1/1P1KP1nP/8 w - - 0 1",
} satisfies ContentFile;
