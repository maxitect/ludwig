import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-18",
  title: "Daily cipher, 18 January",
  difficulty: 1,
  daily: "2027-01-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "the dog did not bark, but then the dog was at the groomer's.",
  shift: 24,
} satisfies Content;
