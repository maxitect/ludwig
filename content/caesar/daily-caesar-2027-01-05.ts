import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-05",
  title: "Daily cipher, 5 January",
  difficulty: 2,
  daily: "2027-01-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "if the story is perfect, ask who had time to practise it.",
  shift: 17,
} satisfies Content;
