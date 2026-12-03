import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-knl6ydfk",
  title: "Lichess Last Move 32",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game kNl6YDFK (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "8/2p4p/1k4p1/4pb2/5p2/2R2P1P/1r1K1P2/2b2B2 w - - 0 36",
  solutionPlies: [
    {
      fromFile: "c",
      fromRank: 2,
      toFile: "c",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
