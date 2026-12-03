import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-900ol",
  title: "Daily 2027-09-02",
  difficulty: 4,
  sourceNote: "Lichess puzzle 900OL",
  daily: "2027-09-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/pp6/1kp2Q2/3p1p2/PP1P1P2/2r5/1r6/5K2 w - - 0 1",
} satisfies ContentFile;
