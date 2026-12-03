import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-ysvncbaa",
  title: "Lichess Last Move 39",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game ySvNcBaA (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2r4r/2bk4/p1p2RQ1/3p2p1/1P1P4/P3P2P/1B1N1K1q/2R3q1 w - - 0 32",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 2,
      toFile: "g",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
