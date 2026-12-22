import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-10",
  title: "Daily cipher, 10 August",
  difficulty: 2,
  daily: "2027-08-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "read the label on the parcel before you admire what was inside.",
  shift: 8,
} satisfies Content;
