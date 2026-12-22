import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-07",
  title: "Daily cipher, 7 December",
  difficulty: 2,
  daily: "2027-12-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "a new hat and an old debt seldom travel together for long.",
  shift: 20,
} satisfies Content;
