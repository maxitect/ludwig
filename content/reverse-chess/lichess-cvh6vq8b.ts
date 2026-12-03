import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-cvh6vq8b",
  title: "Lichess Last Move 10",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game cVH6vq8b (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-10T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2k3r1/ppp5/4Pp2/P4P2/3PB3/4P3/1P1B1K1b/R5b1 w - - 0 30",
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
