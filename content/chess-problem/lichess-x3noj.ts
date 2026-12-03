import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-x3noj",
  title: "Daily 2027-07-07",
  difficulty: 2,
  sourceNote: "Lichess puzzle x3NOj",
  daily: "2027-07-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4rr2/ppp4R/1b2kp2/8/1Q1pPpq1/1P1P2P1/1PP5/6KR w - - 0 1",
} satisfies ContentFile;
