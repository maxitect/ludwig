import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-20",
  title: "Daily cipher, 20 February",
  difficulty: 4,
  daily: "2027-02-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "find the last person to see the key and the first to miss it",
  given: ["e", "i", "k", "l", "s", "t", "y"],
} satisfies Content;
