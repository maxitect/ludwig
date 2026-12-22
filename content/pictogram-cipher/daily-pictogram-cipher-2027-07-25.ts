import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-25",
  title: "Daily cipher, 25 July",
  difficulty: 5,
  daily: "2027-07-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is no smoke in his story and yet his coat smells of it",
  given: ["c", "d", "f", "l", "m"],
} satisfies Content;
