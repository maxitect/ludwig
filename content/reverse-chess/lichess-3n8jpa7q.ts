import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-3n8jpa7q",
  title: "Lichess Last Move 19",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game 3N8jpA7q (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2q3r/2p1bpk1/1pQ4p/3p1b2/3P4/KpP5/P3B3/3R3R w - - 0 30",
  solutionPlies: [
    {
      fromFile: "a",
      fromRank: 4,
      toFile: "b",
      toRank: 3,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
