import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fgqxw",
  title: "Daily 2027-02-19",
  difficulty: 4,
  sourceNote: "Lichess puzzle fgQxw",
  daily: "2027-02-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr3r/pp1n4/8/3N2p1/1QNPppb1/P3P3/1P3bBq/R4K2 w - - 0 1",
} satisfies ContentFile;
