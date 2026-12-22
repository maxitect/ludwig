import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-25",
  title: "Daily cipher, 25 October",
  difficulty: 1,
  daily: "2027-10-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "the milkman and the insomniac are the two friends of justice.",
  shift: 22,
} satisfies Content;
