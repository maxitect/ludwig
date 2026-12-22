import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-06",
  title: "Daily cipher, 6 June",
  difficulty: 5,
  daily: "2027-06-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "the woman in the red coat was seen twice in places far apart",
  given: ["a", "d", "f", "s", "w"],
} satisfies Content;
