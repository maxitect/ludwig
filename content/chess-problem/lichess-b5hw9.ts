import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-b5hw9",
  title: "Daily 2027-11-19",
  difficulty: 2,
  sourceNote: "Lichess puzzle b5hw9",
  daily: "2027-11-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4r2k/p3q1p1/1p5p/2b2p2/5Q2/PBB5/1P3PPP/6K1 w - - 0 1",
} satisfies ContentFile;
