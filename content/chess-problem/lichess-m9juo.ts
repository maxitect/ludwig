import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-m9juo",
  title: "Daily 2027-10-15",
  difficulty: 2,
  sourceNote: "Lichess puzzle M9JUo",
  daily: "2027-10-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/1p5p/b6k/P3Qp2/2p1p2P/2Pr4/5qPK/6R1 w - - 0 1",
} satisfies ContentFile;
