import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-9geap",
  title: "Daily 2027-07-17",
  difficulty: 2,
  sourceNote: "Lichess puzzle 9GEaP",
  daily: "2027-07-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3rr2k/pp2N1pp/3B4/2p5/b1B2R2/8/PP4PP/2K5 w - - 0 1",
} satisfies ContentFile;
