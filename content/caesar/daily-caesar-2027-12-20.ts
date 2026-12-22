import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-20",
  title: "Daily cipher, 20 December",
  difficulty: 1,
  daily: "2027-12-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "a late bus has ruined more alibis than any detective ever did.",
  shift: 22,
} satisfies Content;
