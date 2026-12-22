import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-15",
  title: "Daily cipher, 15 February",
  difficulty: 1,
  daily: "2027-02-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "a second visit is cheap, and doors open wider the second time.",
  shift: 23,
} satisfies Content;
