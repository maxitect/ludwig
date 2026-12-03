import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2yzqt",
  title: "Daily 2027-07-24",
  difficulty: 4,
  sourceNote: "Lichess puzzle 2yZQt",
  daily: "2027-07-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/5Q2/2p3pk/pp1pR2r/3P4/1KP5/PP6/2q5 w - - 0 1",
} satisfies ContentFile;
