import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-epnfb",
  title: "Daily 2027-01-26",
  difficulty: 5,
  sourceNote: "Lichess puzzle EPNFb",
  daily: "2027-01-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2rqr3/1bp1k1pQ/pp1ppbP1/8/2PP4/1PN1P3/PB4PP/5RK1 w - - 0 1",
} satisfies ContentFile;
