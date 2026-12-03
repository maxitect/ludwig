import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fsz3p",
  title: "Daily 2027-08-26",
  difficulty: 2,
  sourceNote: "Lichess puzzle fSZ3p",
  daily: "2027-08-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1r1k4/R4ppp/4b3/3r4/P2Pp3/4P3/1qQ2PPP/5K1R w - - 0 1",
} satisfies ContentFile;
