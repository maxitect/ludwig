import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-24",
  title: "Daily cipher, 24 October",
  difficulty: 5,
  daily: "2027-10-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "he could not say what colour it was but he knew it had gone",
  given: ["b", "g", "i", "k", "s", "y"],
} satisfies Content;
