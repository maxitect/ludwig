import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-01",
  title: "Daily cipher, 1 June",
  difficulty: 2,
  daily: "2027-06-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "borrowed books go home eventually; borrowed money needs a detective.",
  shift: 8,
} satisfies Content;
