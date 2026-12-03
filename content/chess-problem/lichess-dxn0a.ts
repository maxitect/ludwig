import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dxn0a",
  title: "Daily 2027-10-29",
  difficulty: 1,
  sourceNote: "Lichess puzzle DxN0a",
  daily: "2027-10-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/2p5/kp6/q5p1/P7/5QP1/5P2/6K1 w - - 0 1",
} satisfies ContentFile;
