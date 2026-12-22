import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-22",
  title: "Daily cipher, 22 February",
  difficulty: 1,
  daily: "2027-02-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "start with what cannot be moved and work outwards.",
  shift: 23,
} satisfies Content;
