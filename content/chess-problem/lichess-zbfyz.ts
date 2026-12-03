import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zbfyz",
  title: "Daily 2027-07-29",
  difficulty: 4,
  sourceNote: "Lichess puzzle zbFYz",
  daily: "2027-07-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/1R3pp1/2p4p/2P5/3p1Q2/3q2PP/3r1PK1/8 w - - 0 1",
} satisfies ContentFile;
