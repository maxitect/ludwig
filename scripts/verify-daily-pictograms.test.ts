import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ContentFile } from "./content-files";
import { verifyDailyPictograms } from "./verify-puzzles";

const contentDir = path.resolve("content");

const file = (given: string[], daily?: string): ContentFile => ({
  typeKey: "pictogram-cipher",
  slug: "burned-letter",
  file: "burned-letter.ts",
  meta: { slug: "burned-letter", title: "Burned Letter", difficulty: 4, daily },
  content: { plaintext: "every letter was burned except the last", given },
});

describe("verifyDailyPictograms", () => {
  const ambiguous = ["e", "t", "a", "r", "b", "u", "x"];

  it("fails a dated pictogram whose word has a second reading", () => {
    const failures = verifyDailyPictograms([file(ambiguous, "2030-01-05")], contentDir);
    expect(failures).toHaveLength(1);
    expect(failures[0].error).toMatch(/"burned" also reads as: .*buried/);
  });

  it("leaves the same pictogram to the advisory list when it is not a daily", () => {
    expect(verifyDailyPictograms([file(ambiguous)], contentDir)).toEqual([]);
  });
});
