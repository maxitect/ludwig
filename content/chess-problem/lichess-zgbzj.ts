import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zgbzj",
  title: "Daily 2027-10-17",
  difficulty: 4,
  sourceNote: "Lichess puzzle zgbzJ",
  daily: "2027-10-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1r1/p3P1k1/2p1R2p/3p1Q2/3P4/2P3q1/PP2K1P1/8 w - - 0 1",
} satisfies ContentFile;
