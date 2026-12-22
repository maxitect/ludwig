import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-01",
  title: "Daily cipher, 1 November",
  difficulty: 1,
  daily: "2027-11-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "do not leave the room while someone is rehearsing their answer.",
  shift: 2,
} satisfies Content;
