import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qal4f",
  title: "Daily 2027-04-05",
  difficulty: 4,
  sourceNote: "Lichess puzzle QaL4F",
  daily: "2027-04-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4Rrk1/5p2/5Qpp/1p6/2p5/2P5/q4PPP/1r2R1K1 w - - 0 1",
} satisfies ContentFile;
