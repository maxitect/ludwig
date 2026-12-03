import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-zwh6o7ih",
  title: "Lichess Last Move 11",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game Zwh6O7ih (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-17T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2q1bn1/5k2/4pp2/pN1p2P1/Qn1PPB2/3P4/1P2K1r1/R4q2 w - - 0 22",
  solutionPlies: [
    {
      fromFile: "f",
      fromRank: 2,
      toFile: "f",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
