import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-21",
  title: "Daily cipher, 21 August",
  difficulty: 4,
  daily: "2027-08-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "the cook has kind eyes but she counts the spoons every night",
  given: ["b", "d", "e", "g", "k", "p", "s", "v"],
} satisfies Content;
