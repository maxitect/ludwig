import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rzv41",
  title: "Daily 2027-06-11",
  difficulty: 1,
  sourceNote: "Lichess puzzle rzv41",
  daily: "2027-06-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b2rk1/pp3ppp/8/q3pN2/2P1p1Q1/b1P5/2K2PPP/3R1B1R w - - 0 1",
} satisfies ContentFile;
