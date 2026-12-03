import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hbdsj",
  title: "Daily 2026-12-18",
  difficulty: 1,
  sourceNote: "Lichess puzzle HBdsJ",
  daily: "2026-12-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2q1rk1/p2n1p1p/1p2p1p1/3bQ3/6N1/2N5/PP4PP/3R1RK1 w - - 0 1",
} satisfies ContentFile;
