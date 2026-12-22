import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-21",
  title: "Daily cipher, 21 February",
  difficulty: 5,
  daily: "2027-02-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "the milk on the step was left out in the heat for two days",
  given: ["d", "m", "n", "p", "r", "y"],
} satisfies Content;
