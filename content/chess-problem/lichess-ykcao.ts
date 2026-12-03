import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ykcao",
  title: "Daily 2027-09-09",
  difficulty: 1,
  sourceNote: "Lichess puzzle YKcao",
  daily: "2027-09-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q3r/pp2k2p/3ppn1Q/1B1P3p/3P4/7P/PPP3P1/6KR w - - 0 1",
} satisfies ContentFile;
