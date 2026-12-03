import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-t6ij5kyn",
  title: "Lichess Last Move 18",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game T6Ij5kYn (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rn1q4/p4p2/kPp1p3/3pQ3/4P3/2R3P1/3B1P2/R4BK1 b - - 0 28",
  solutionPlies: [
    {
      fromFile: "a",
      fromRank: 5,
      toFile: "b",
      toRank: 6,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
