import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-10",
  title: "Daily cipher, 10 April",
  difficulty: 4,
  daily: "2027-04-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "she keeps her letters in a tin at the back of the airing cupboard",
  given: ["c", "d", "e", "f", "g", "k", "l", "o", "p", "t"],
} satisfies Content;
