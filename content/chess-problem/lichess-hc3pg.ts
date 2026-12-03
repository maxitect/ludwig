import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hc3pg",
  title: "Daily 2027-07-28",
  difficulty: 3,
  sourceNote: "Lichess puzzle hc3PG",
  daily: "2027-07-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r7/ppp1qkpQ/4p2p/2bpP3/5rP1/2P4P/PPBN4/R6K w - - 0 1",
} satisfies ContentFile;
