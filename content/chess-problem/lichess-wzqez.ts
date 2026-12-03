import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wzqez",
  title: "Daily 2027-01-17",
  difficulty: 1,
  sourceNote: "Lichess puzzle wZQEz",
  daily: "2027-01-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "3r1r1k/pq4p1/1p3bP1/2p2PB1/4P2p/1Q6/PP4K1/R6R w - - 0 1",
} satisfies ContentFile;
