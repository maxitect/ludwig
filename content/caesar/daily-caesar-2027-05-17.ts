import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-17",
  title: "Daily cipher, 17 May",
  difficulty: 1,
  daily: "2027-05-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "a blank page after a full one is a message in its own right.",
  shift: 25,
} satisfies Content;
