import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-06",
  title: "Daily cipher, 6 April",
  difficulty: 2,
  daily: "2027-04-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "do your thinking on the stairs, where nobody can interrupt you.",
  shift: 17,
} satisfies Content;
