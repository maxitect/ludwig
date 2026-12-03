import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qty4c",
  title: "Daily 2026-12-15",
  difficulty: 3,
  sourceNote: "Lichess puzzle qTY4c",
  daily: "2026-12-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5k1/p1p2ppp/3p4/5P2/2n5/2P1rQ2/P1P2PPq/R3RK2 w - - 0 1",
} satisfies ContentFile;
