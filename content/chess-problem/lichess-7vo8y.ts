import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-7vo8y",
  title: "Daily 2027-02-26",
  difficulty: 1,
  sourceNote: "Lichess puzzle 7vO8y",
  daily: "2027-02-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q1rk1/1b3p1p/p1pp2p1/8/4n1N1/2Q4P/PPP2PP1/3R1RK1 w - - 0 1",
} satisfies ContentFile;
