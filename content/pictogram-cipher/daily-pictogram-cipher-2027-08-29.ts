import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-29",
  title: "Daily cipher, 29 August",
  difficulty: 5,
  daily: "2027-08-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "ask to see the picture that they took down before you came",
  given: ["d", "e", "m", "n", "p"],
} satisfies Content;
