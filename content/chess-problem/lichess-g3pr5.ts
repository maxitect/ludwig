import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-g3pr5",
  title: "Daily 2027-09-12",
  difficulty: 4,
  sourceNote: "Lichess puzzle g3PR5",
  daily: "2027-09-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/1p3p2/2p3pk/p7/Pb1QPqp1/5P1P/1P4P1/7K w - - 0 1",
} satisfies ContentFile;
