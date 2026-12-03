import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-sfhp9uos",
  title: "Lichess Last Move 42",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game SFHP9uOs (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "3rkb1r/pp3bpp/2p2p2/2n2P2/1n2P1PN/7P/PPq1K1B1/R2q2NR w k - 0 24",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 2,
      toFile: "d",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
