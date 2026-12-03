import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-277sq",
  title: "Daily 2027-01-02",
  difficulty: 1,
  sourceNote: "Lichess puzzle 277sq",
  daily: "2027-01-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r7/ppp5/7R/3P2p1/4R3/1KPP1kp1/P5r1/8 w - - 0 1",
} satisfies ContentFile;
