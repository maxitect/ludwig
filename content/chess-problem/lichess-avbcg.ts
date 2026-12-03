import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-avbcg",
  title: "Daily 2027-08-18",
  difficulty: 4,
  sourceNote: "Lichess puzzle AvbcG",
  daily: "2027-08-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qkbnr/1pp2pp1/p1np3p/4N3/2B1P3/2N5/PPPP1PPP/R1Bb1RK1 w kq - 0 1",
} satisfies ContentFile;
