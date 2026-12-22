import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-25",
  title: "Daily cipher, 25 May",
  difficulty: 2,
  daily: "2027-05-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "when luck keeps favouring one suspect, ask who is arranging it.",
  shift: 11,
} satisfies Content;
