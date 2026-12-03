import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jrghv",
  title: "Daily 2027-04-04",
  difficulty: 3,
  sourceNote: "Lichess puzzle JrGHv",
  daily: "2027-04-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/p7/7R/k1K3p1/P2p4/3p2q1/1PP5/8 w - - 0 1",
} satisfies ContentFile;
