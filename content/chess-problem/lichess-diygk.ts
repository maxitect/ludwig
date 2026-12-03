import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-diygk",
  title: "Daily 2027-02-27",
  difficulty: 2,
  sourceNote: "Lichess puzzle Diygk",
  daily: "2027-02-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1Q6/6k1/2rq1p2/3B1P1p/4P2P/4K3/8/8 w - - 0 1",
} satisfies ContentFile;
