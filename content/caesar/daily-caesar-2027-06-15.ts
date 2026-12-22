import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-15",
  title: "Daily cipher, 15 June",
  difficulty: 2,
  daily: "2027-06-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "those who say they never gossip are invaluable if asked politely.",
  shift: 17,
} satisfies Content;
