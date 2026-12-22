import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-20",
  title: "Daily cipher, 20 April",
  difficulty: 2,
  daily: "2027-04-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "the vicar was very helpful, which is not the same as being truthful.",
  shift: 11,
} satisfies Content;
