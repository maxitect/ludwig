import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-eag8t",
  title: "Daily 2027-04-20",
  difficulty: 4,
  sourceNote: "Lichess puzzle eAG8T",
  daily: "2027-04-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r3/1p3kpp/p3np2/5Q2/3q4/BB3P2/P5PP/5K2 w - - 0 1",
} satisfies ContentFile;
