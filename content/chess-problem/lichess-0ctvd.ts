import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0ctvd",
  title: "Daily 2027-09-30",
  difficulty: 2,
  sourceNote: "Lichess puzzle 0cTVD",
  daily: "2027-09-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b1Qqkr/pppp2pp/8/2PNN3/3nP3/8/PPP3PP/R1BK3n w - - 0 1",
} satisfies ContentFile;
