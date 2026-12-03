import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-pjgnzovg",
  title: "Lichess Last Move 04",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game PjgnZOVg (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1B5/1p1kn1p1/p1n1pp2/3p2r1/3P2p1/1PN5/P1P2PP1/R2QR1K1 b - - 0 18",
  solutionPlies: [
    {
      fromFile: "c",
      fromRank: 7,
      toFile: "c",
      toRank: 8,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
