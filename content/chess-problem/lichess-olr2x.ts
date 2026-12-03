import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-olr2x",
  title: "Daily 2027-08-05",
  difficulty: 1,
  sourceNote: "Lichess puzzle Olr2x",
  daily: "2027-08-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6rk/pp1r2p1/1n1n2Q1/8/8/6RP/PP4P1/6K1 w - - 0 1",
} satisfies ContentFile;
