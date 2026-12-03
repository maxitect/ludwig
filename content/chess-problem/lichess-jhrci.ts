import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jhrci",
  title: "Daily 2027-03-21",
  difficulty: 4,
  sourceNote: "Lichess puzzle jhrcI",
  daily: "2027-03-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r4/1kp1bppp/R4n2/1pP1p3/8/3q4/5PPP/R5K1 w - - 0 1",
} satisfies ContentFile;
