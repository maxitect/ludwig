import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vw46n",
  title: "Daily 2027-04-10",
  difficulty: 4,
  sourceNote: "Lichess puzzle vW46N",
  daily: "2027-04-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rk1/1r6/3q1Pp1/3p3Q/2pBbR2/2P1P2P/P6K/8 w - - 0 1",
} satisfies ContentFile;
