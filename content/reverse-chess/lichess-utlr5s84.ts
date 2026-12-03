import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-utlr5s84",
  title: "Lichess Last Move 27",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game UtLR5s84 (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "8/8/1p3r1k/p5p1/2P4p/P3R2P/4B1K1/3R1b2 w - - 0 39",
  solutionPlies: [
    {
      fromFile: "f",
      fromRank: 2,
      toFile: "f",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
