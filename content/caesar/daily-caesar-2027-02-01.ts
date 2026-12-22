import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-01",
  title: "Daily cipher, 1 February",
  difficulty: 1,
  daily: "2027-02-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "he remembers the exact minute, which is more than honest people manage.",
  shift: 5,
} satisfies Content;
