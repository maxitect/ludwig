import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4ztsd",
  title: "Daily 2027-02-01",
  difficulty: 1,
  sourceNote: "Lichess puzzle 4ZTSd",
  daily: "2027-02-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6k1/pp3prp/2pR4/3p4/1P4rP/8/7K/6R1 w - - 0 1",
} satisfies ContentFile;
