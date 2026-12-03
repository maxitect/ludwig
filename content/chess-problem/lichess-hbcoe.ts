import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hbcoe",
  title: "Daily 2027-04-11",
  difficulty: 5,
  sourceNote: "Lichess puzzle HBcOe",
  daily: "2027-04-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r4r/R3nQ1p/2k1p3/3p4/1p1P1B2/4P2P/2p1qPP1/6K1 w - - 0 1",
} satisfies ContentFile;
