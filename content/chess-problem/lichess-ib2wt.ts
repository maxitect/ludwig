import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ib2wt",
  title: "Daily 2027-11-23",
  difficulty: 1,
  sourceNote: "Lichess puzzle iB2wT",
  daily: "2027-11-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r4rk1/pp1b1p2/2p2P1Q/6n1/1P1P4/P2q4/6PP/1R3RK1 w - - 0 1",
} satisfies ContentFile;
