import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q9ikh",
  title: "Daily 2027-11-12",
  difficulty: 5,
  sourceNote: "Lichess puzzle Q9iKh",
  daily: "2027-11-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4k3/p2b3p/7q/4Np2/3Pp3/1Qr1P1r1/PP4P1/5RK1 w - - 0 1",
} satisfies ContentFile;
