import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-crtmd",
  title: "Daily 2027-06-25",
  difficulty: 5,
  sourceNote: "Lichess puzzle CrtMd",
  daily: "2027-06-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r7/1pr2p2/3kp1pp/2Np4/1PnP1PPP/1PP5/p3R3/4R1K1 w - - 0 1",
} satisfies ContentFile;
