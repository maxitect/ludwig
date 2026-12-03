import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-jysxi8wc",
  title: "Lichess Last Move 34",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game jYSxI8wC (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2k3r1/1pp5/p1b2P2/6P1/8/4B3/PP3K1r/3RR1q1 w - - 0 31",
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
