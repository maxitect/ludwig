import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3f66b",
  title: "Daily 2027-02-10",
  difficulty: 5,
  sourceNote: "Lichess puzzle 3F66b",
  daily: "2027-02-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b4r/3p1pk1/4p3/1pp3b1/4PP2/1B1P2Q1/PqP1K3/6R1 w - - 0 1",
} satisfies ContentFile;
