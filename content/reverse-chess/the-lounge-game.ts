import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "the-lounge-game",
  title: "The Lounge Game",
  difficulty: 3,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: stepPublishedAt(5),
  volume: "the-snowed-in-case",
  volumePosition: 5,
} satisfies ContentMeta;

// Proof game: f4 b6 Nc3 e6 d4 a5 Rb1 c6 Be3 Bb4 g3 Bxc3+
export const content = {
  mode: "last_move",
  fen: "rnbqk1nr/3p1ppp/1pp1p3/p7/3P1P2/2b1B1P1/PPP1P2P/1R1QKBNR w Kkq - 0 7",
  solutionPlies: [
    {
      fromFile: "b",
      fromRank: 4,
      toFile: "c",
      toRank: 3,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
