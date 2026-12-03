import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-02ait",
  title: "Daily 2027-01-22",
  difficulty: 1,
  sourceNote: "Lichess puzzle 02aIt",
  daily: "2027-01-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4k3/p1p4R/1p2K3/5P2/1P1p4/P1r5/8/8 w - - 0 1",
} satisfies ContentFile;
