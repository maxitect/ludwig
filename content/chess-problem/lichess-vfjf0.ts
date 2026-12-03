import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vfjf0",
  title: "Daily 2027-09-29",
  difficulty: 1,
  sourceNote: "Lichess puzzle vfJF0",
  daily: "2027-09-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5rk1/1p1b1q1p/p7/3pQ2p/4p3/2B4P/PP3PP1/1B4K1 w - - 0 1",
} satisfies ContentFile;
