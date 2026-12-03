import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kfy4m",
  title: "Daily 2027-07-21",
  difficulty: 1,
  sourceNote: "Lichess puzzle kFy4m",
  daily: "2027-07-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "nkb4r/2p2p1p/B3p1p1/1P1rNn2/P2P4/4P1P1/5PP1/R1R3K1 w - - 0 1",
} satisfies ContentFile;
