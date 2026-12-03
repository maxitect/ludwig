import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tudcd",
  title: "Daily 2027-02-06",
  difficulty: 1,
  sourceNote: "Lichess puzzle TUdcD",
  daily: "2027-02-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rnb2r1k/ppq3pp/2p1B3/4b3/3P2Q1/2P5/PP4PP/R1B2RK1 w - - 0 1",
} satisfies ContentFile;
