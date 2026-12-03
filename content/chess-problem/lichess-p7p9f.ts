import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-p7p9f",
  title: "Daily 2027-01-01",
  difficulty: 5,
  sourceNote: "Lichess puzzle P7P9F",
  daily: "2027-01-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r7/p3pr1k/bp2N1pB/2p5/6P1/5P2/P4K2/n6R w - - 0 1",
} satisfies ContentFile;
