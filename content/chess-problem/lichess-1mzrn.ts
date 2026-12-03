import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-1mzrn",
  title: "Daily 2027-04-15",
  difficulty: 4,
  sourceNote: "Lichess puzzle 1MzRN",
  daily: "2027-04-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/4b2p/4q1pQ/1p1bp3/1B2n3/6PP/r1PP2P1/5R1K w - - 0 1",
} satisfies ContentFile;
