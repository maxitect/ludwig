import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-16",
  title: "Daily cipher, 16 November",
  difficulty: 2,
  daily: "2027-11-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "there are easier ways to lose a wheelbarrow than to push it into a pond.",
  shift: 19,
} satisfies Content;
