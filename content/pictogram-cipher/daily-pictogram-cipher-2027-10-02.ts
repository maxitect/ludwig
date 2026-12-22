import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-02",
  title: "Daily cipher, 2 October",
  difficulty: 4,
  daily: "2027-10-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "he hums when he is nervous and he has been humming since lunch",
  given: ["a", "b", "d", "e", "h", "l", "r", "w"],
} satisfies Content;
