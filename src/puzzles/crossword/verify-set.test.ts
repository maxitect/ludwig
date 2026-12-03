import { describe, expect, it } from "vitest";
import { cells, clues } from "./fixture";
import { clueKey, verifyCrosswordSet, type CrosswordEntry } from "./verify-set";

const ALL = ["CRANE", "ASHES", "PLAIN", "CLASP", "ARHPA", "EVSEN"];

const entry = (
  slug: string,
  title: string,
  overrides: Partial<CrosswordEntry> = {},
): CrosswordEntry => ({
  slug,
  title,
  content: { style: "mini", cells, clues },
  ...overrides,
});

const withClue = (text: string): CrosswordEntry["content"] => ({
  style: "mini",
  cells,
  clues: clues.map((c, i) => (i === 0 ? { ...c, clueText: text } : c)),
});

const problems = (entries: CrosswordEntry[], allowList = ALL) =>
  verifyCrosswordSet(entries, { allowList });

describe("verifyCrosswordSet", () => {
  it("accepts one crossword", () => {
    expect(problems([entry("a", "Quiet Hours")]).size).toBe(0);
  });

  it("fails a clue text used in two crosswords", () => {
    const failures = problems([entry("a", "One"), entry("b", "Two")]);
    expect(failures.get("b")?.[0]).toMatch(/is also a clue of a/);
  });

  it("ignores case and punctuation when it compares clues", () => {
    expect(clueKey("Grip  tightly!")).toBe(clueKey("grip tightly"));
    const failures = problems([
      entry("a", "One"),
      entry("b", "Two", { content: withClue("A TALL wading bird, or a lifting machine.") }),
    ]);
    expect(failures.get("b")?.join()).toMatch(/is also a clue of a/);
  });

  it("fails a title used twice", () => {
    const failures = problems([
      entry("a", "Night Train"),
      entry("b", "night train", { content: withClue("Another clue") }),
    ]);
    expect(failures.get("b")?.join()).toMatch(/title "night train" is already the title of a/);
  });

  describe("a daily", () => {
    it("fails a title that is one of its answers", () => {
      const failures = problems([entry("a", "Ashes To Ashes", { daily: "2027-01-04" })]);
      expect(failures.get("a")?.join()).toMatch(/title contains "ASHES"/);
    });

    it("fails a title that shares a root with an answer", () => {
      const failures = problems([entry("a", "Cranes", { daily: "2027-01-04" })]);
      expect(failures.get("a")?.join()).toMatch(/title contains "CRANES"/);
    });

    it("lets a title use the, and and for", () => {
      expect(
        problems([entry("a", "The Long And Short Of It", { daily: "2027-01-04" })]).size,
      ).toBe(0);
    });

    it("fails an answer that is not in the allow-list", () => {
      const failures = problems(
        [entry("a", "Quiet Hours", { daily: "2027-01-04" })],
        ALL.filter((word) => word !== "ASHES"),
      );
      expect(failures.get("a")?.join()).toMatch(/ASHES is not in the daily Mini word list/);
    });

    it("does not hold a curated crossword to the allow-list", () => {
      expect(problems([entry("a", "Quiet Hours")], ["CRANE"]).size).toBe(0);
    });
  });
});
