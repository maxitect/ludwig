import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-06",
  title: "Daily cipher, 6 November",
  difficulty: 4,
  daily: "2027-11-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "if the dust on the shelf has a clean square then something has moved",
  given: ["d", "e", "h", "m", "s", "u", "v"],
} satisfies Content;
