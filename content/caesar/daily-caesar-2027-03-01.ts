import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-01",
  title: "Daily cipher, 1 March",
  difficulty: 1,
  daily: "2027-03-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "a man with nothing to hide rarely offers to show you his shed.",
  shift: 1,
} satisfies Content;
