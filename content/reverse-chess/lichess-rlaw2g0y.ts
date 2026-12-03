import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-rlaw2g0y",
  title: "Lichess Last Move 05",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game RLaw2g0y (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rn2r1k1/7p/2pb2p1/1p3bB1/8/KpN2N2/P5PP/R3R3 w - - 0 22",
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
