import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3ayll",
  title: "Daily 2027-06-02",
  difficulty: 2,
  sourceNote: "Lichess puzzle 3aYll",
  daily: "2027-06-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1r1B4/3nPkp1/p1p5/3b2P1/P7/8/8/4R1K1 w - - 0 1",
} satisfies ContentFile;
