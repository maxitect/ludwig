import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-pnbbk",
  title: "Daily 2027-08-17",
  difficulty: 3,
  sourceNote: "Lichess puzzle pnBBk",
  daily: "2027-08-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/ppp3Rp/2n5/1B1p3N/3Pp3/2P4b/PP1r3q/R1K3Q1 w - - 0 1",
} satisfies ContentFile;
