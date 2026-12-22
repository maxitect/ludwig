import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-07",
  title: "Daily cipher, 7 February",
  difficulty: 5,
  daily: "2027-02-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "when the story changes write down both and ask which one he prefers",
  given: ["a", "b", "d", "e", "y"],
} satisfies Content;
