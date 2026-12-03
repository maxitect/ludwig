import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-eu5jj",
  title: "Daily 2027-02-04",
  difficulty: 4,
  sourceNote: "Lichess puzzle Eu5Jj",
  daily: "2027-02-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r3/pp3p1k/2p2P1p/3r4/1P3Q2/2qnP3/P3KP1P/1B4R1 w - - 0 1",
} satisfies ContentFile;
