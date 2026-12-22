import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-13",
  title: "Daily cipher, 13 December",
  difficulty: 1,
  daily: "2027-12-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "he was keen to help carry the trunk, so long as nobody opened it.",
  shift: 24,
} satisfies Content;
