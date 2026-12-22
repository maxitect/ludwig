import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-21",
  title: "Daily cipher, 21 December",
  difficulty: 2,
  daily: "2027-12-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "the thief knew about the loose tile, which hardly anybody did.",
  shift: 17,
} satisfies Content;
