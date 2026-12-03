import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3oqor",
  title: "Daily 2027-11-14",
  difficulty: 2,
  sourceNote: "Lichess puzzle 3Oqor",
  daily: "2027-11-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r1r1k1/5ppp/p2b4/2q5/2P1n3/3PpQP1/PB5P/4RRK1 w - - 0 1",
} satisfies ContentFile;
