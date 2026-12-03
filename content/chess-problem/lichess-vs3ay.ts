import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vs3ay",
  title: "Daily 2026-12-05",
  difficulty: 3,
  sourceNote: "Lichess puzzle vS3AY",
  daily: "2026-12-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1r5k/6b1/4B2p/p3p1R1/2pP1p2/qbP2P2/7Q/1K5R w - - 0 1",
} satisfies ContentFile;
