import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fuctr",
  title: "Daily 2027-08-20",
  difficulty: 1,
  sourceNote: "Lichess puzzle fUctr",
  daily: "2027-08-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q2rk/1pp2p2/p1np4/5R2/2b1P1Q1/P2P3P/1PP3P1/R5K1 w - - 0 1",
} satisfies ContentFile;
