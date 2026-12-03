import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-psgqo",
  title: "Daily 2027-01-23",
  difficulty: 2,
  sourceNote: "Lichess puzzle PsGQo",
  daily: "2027-01-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "3r1q2/4bk2/2p1b1pQ/1pPNp3/1P1nP3/P5R1/5P2/2K4R w - - 0 1",
} satisfies ContentFile;
