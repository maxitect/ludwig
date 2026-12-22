import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-30",
  title: "Daily cipher, 30 August",
  difficulty: 1,
  daily: "2027-08-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "let him explain the scratch before you mention that you saw it.",
  shift: 21,
} satisfies Content;
