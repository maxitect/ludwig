import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4nuwk",
  title: "Daily 2027-01-27",
  difficulty: 1,
  sourceNote: "Lichess puzzle 4NUWk",
  daily: "2027-01-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/7p/2q2kp1/2Q1p3/3pb2P/6PB/4P2K/8 w - - 0 1",
} satisfies ContentFile;
