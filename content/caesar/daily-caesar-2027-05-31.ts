import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-31",
  title: "Daily cipher, 31 May",
  difficulty: 1,
  daily: "2027-05-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "the lodger pays in advance and nobody has thought to wonder why.",
  shift: 4,
} satisfies Content;
