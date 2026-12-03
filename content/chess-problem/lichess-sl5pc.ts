import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-sl5pc",
  title: "Daily 2027-03-14",
  difficulty: 2,
  sourceNote: "Lichess puzzle Sl5pC",
  daily: "2027-03-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qkb1r/pp1bn1pp/2pp1pn1/5NB1/4PP2/2N5/PPP1B1PP/R2QK2R w KQkq - 0 1",
} satisfies ContentFile;
