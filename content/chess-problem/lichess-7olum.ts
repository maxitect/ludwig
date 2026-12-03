import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-7olum",
  title: "Daily 2027-01-19",
  difficulty: 3,
  sourceNote: "Lichess puzzle 7OLum",
  daily: "2027-01-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2q1b1r/pp5k/2p1pn1p/5b1Q/2BP4/8/PPP2P1P/R1B1K1R1 w Q - 0 1",
} satisfies ContentFile;
