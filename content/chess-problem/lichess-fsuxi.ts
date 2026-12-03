import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fsuxi",
  title: "Daily 2027-04-01",
  difficulty: 5,
  sourceNote: "Lichess puzzle fsuXi",
  daily: "2027-04-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6n1/p5kp/1pr1P3/6q1/1P4n1/3Q4/P5PP/5RK1 w - - 0 1",
} satisfies ContentFile;
