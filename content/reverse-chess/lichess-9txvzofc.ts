import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-9txvzofc",
  title: "Lichess Last Move 21",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game 9txvzofC (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r6r/ppQ3p1/5nk1/5b2/8/1P3PpK/P2P3P/4R3 w - - 0 33",
  solutionPlies: [
    {
      fromFile: "h",
      fromRank: 4,
      toFile: "g",
      toRank: 3,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
