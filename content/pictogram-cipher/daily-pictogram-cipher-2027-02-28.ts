import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-28",
  title: "Daily cipher, 28 February",
  difficulty: 5,
  daily: "2027-02-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "the window latch was broken long before the night in question",
  given: ["d", "e", "g", "k", "l"],
} satisfies Content;
