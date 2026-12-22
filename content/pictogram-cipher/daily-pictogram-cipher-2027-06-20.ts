import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-20",
  title: "Daily cipher, 20 June",
  difficulty: 5,
  daily: "2027-06-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "he asked what was taken before anyone told him there was a theft",
  given: ["b", "f", "i", "m", "r"],
} satisfies Content;
