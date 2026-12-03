import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hj18l",
  title: "Daily 2027-01-10",
  difficulty: 4,
  sourceNote: "Lichess puzzle Hj18l",
  daily: "2027-01-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "qr4k1/8/6p1/3p4/p1bB4/4P3/5PPP/1Q4K1 w - - 0 1",
} satisfies ContentFile;
