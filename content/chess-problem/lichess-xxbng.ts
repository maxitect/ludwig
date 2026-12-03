import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xxbng",
  title: "Daily 2027-03-18",
  difficulty: 1,
  sourceNote: "Lichess puzzle XxBnG",
  daily: "2027-03-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5rk1/4P2p/2q5/1p6/1B6/P6P/1bp2P2/4R1K1 w - - 0 1",
} satisfies ContentFile;
