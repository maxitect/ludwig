import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-s34ft",
  title: "Daily 2027-03-20",
  difficulty: 3,
  sourceNote: "Lichess puzzle S34fT",
  daily: "2027-03-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1kbr3r/pp3p2/3b3q/3Q4/N7/4P1n1/PP3RB1/2R3K1 w - - 0 1",
} satisfies ContentFile;
