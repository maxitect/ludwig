import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-1ut2d",
  title: "Daily 2027-04-24",
  difficulty: 3,
  sourceNote: "Lichess puzzle 1ut2d",
  daily: "2027-04-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2rqnr1k/1b2b2p/p2p3p/1p2p2P/4P3/1BN2P2/PPP3Q1/2K3RR w - - 0 1",
} satisfies ContentFile;
