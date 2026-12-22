import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-24",
  title: "Daily cipher, 24 April",
  difficulty: 4,
  daily: "2027-04-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "the more often he tells it the better the story seems to get",
  given: ["b", "e", "f", "g", "i", "m", "r", "t", "y"],
} satisfies Content;
