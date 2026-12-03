import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-t1abl",
  title: "Daily 2027-02-09",
  difficulty: 4,
  sourceNote: "Lichess puzzle t1aBL",
  daily: "2027-02-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4b3/6kp/6p1/2p5/1p4NQ/8/1n3PPP/r3qNK1 w - - 0 1",
} satisfies ContentFile;
