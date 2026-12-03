import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ejh5r",
  title: "Daily 2027-06-14",
  difficulty: 4,
  sourceNote: "Lichess puzzle ejH5R",
  daily: "2027-06-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2k3r/2Nnb2p/p2p4/1b2p3/8/PR1Pp3/4BPPP/2R3K1 w - - 0 1",
} satisfies ContentFile;
