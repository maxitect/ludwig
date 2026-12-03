import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nobg5",
  title: "Daily 2027-06-04",
  difficulty: 4,
  sourceNote: "Lichess puzzle NobG5",
  daily: "2027-06-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r4r/1p3p2/1q2knp1/3pp1p1/1B4P1/3BPP1P/6K1/1Q5R w - - 0 1",
} satisfies ContentFile;
