import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kyjpd",
  title: "Daily 2027-11-08",
  difficulty: 1,
  sourceNote: "Lichess puzzle KyJpd",
  daily: "2027-11-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "3k3r/5Q2/pr1bp3/4N3/P3p2p/1p3P1P/1q4P1/3R3K w - - 0 1",
} satisfies ContentFile;
