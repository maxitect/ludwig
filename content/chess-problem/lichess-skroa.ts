import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-skroa",
  title: "Daily 2027-08-04",
  difficulty: 5,
  sourceNote: "Lichess puzzle skroA",
  daily: "2027-08-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/3r3p/pp1pQ3/4p1q1/2P1b3/2P5/P5PP/5RK1 w - - 0 1",
} satisfies ContentFile;
