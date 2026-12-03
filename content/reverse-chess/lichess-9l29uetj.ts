import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-9l29uetj",
  title: "Lichess Last Move 14",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game 9l29UeTj (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1b2rk1/p1p2p2/1p1p1q2/3Pp3/2P1P2p/P5Pp/2PQBPKP/R4R2 w - - 0 25",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 4,
      toFile: "h",
      toRank: 3,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
