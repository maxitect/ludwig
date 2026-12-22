import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-04",
  title: "Daily cipher, 4 December",
  difficulty: 4,
  daily: "2027-12-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "a friendly face at the door does not mean a friendly purpose",
  given: ["a", "c", "e", "h", "m", "t", "y"],
} satisfies Content;
