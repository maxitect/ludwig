import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-03",
  title: "Daily cipher, 3 April",
  difficulty: 4,
  daily: "2027-04-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "the man next door was painting his fence at a very odd hour",
  given: ["a", "e", "m", "u", "v", "w", "y"],
} satisfies Content;
