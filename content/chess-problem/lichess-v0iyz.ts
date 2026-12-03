import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-v0iyz",
  title: "Daily 2027-11-16",
  difficulty: 4,
  sourceNote: "Lichess puzzle V0iYZ",
  daily: "2027-11-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/1pp1r1b1/p2pN1Q1/3PpN2/1PP5/6pq/PB6/5RK1 w - - 0 1",
} satisfies ContentFile;
