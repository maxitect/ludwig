import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-fgrawzap",
  title: "Lichess Last Move 12",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game FgrAWzaP (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1b1qbnr/1ppk2p1/p1Pppp1p/1Q6/4PP2/2N5/PPP1B1PP/R1B1K1NR b KQ - 0 9",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 5,
      toFile: "c",
      toRank: 6,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
