import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-01",
  title: "Daily cipher, 1 February",
  difficulty: 1,
  daily: "2027-02-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "only one glass has been rinsed, so that is the one i want to see.",
  shift: 5,
} satisfies Content;
