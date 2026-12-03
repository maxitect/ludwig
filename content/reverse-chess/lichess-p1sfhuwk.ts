import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-p1sfhuwk",
  title: "Lichess Last Move 35",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game p1Sfhuwk (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnb1k3/ppp3p1/3p1R2/4p3/4P3/3P4/PPP1BK1q/R2Q2q1 w q - 0 21",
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
