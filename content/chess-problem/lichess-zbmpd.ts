import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zbmpd",
  title: "Daily 2027-10-01",
  difficulty: 3,
  sourceNote: "Lichess puzzle zBmpD",
  daily: "2027-10-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1k5r/3r1pp1/1ppp1q2/7p/Q3P3/R5P1/PP3P2/6K1 w - - 0 1",
} satisfies ContentFile;
