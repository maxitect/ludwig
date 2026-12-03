import { describe, expect, it } from "vitest";
import { verifyAnagramSet } from "./verify-set";

const entry = (slug: string, answer: string, definitionHint: string, daily?: string) => ({
  slug,
  daily,
  content: { answer, definitionHint },
});
const options = { dictionary: ["garden", "danger", "silver"], crosswords: [] };

describe("verifyAnagramSet", () => {
  it("accepts distinct answers with clean hints", () => {
    const { failures, secondSolutions } = verifyAnagramSet(
      [entry("a", "silver", "A bright metal."), entry("b", "island", "Ground ringed by sea.")],
      options,
    );
    expect(failures.size).toBe(0);
    expect(secondSolutions).toEqual([]);
  });

  it("fails a repeated answer, ignoring spaces and case", () => {
    const { failures } = verifyAnagramSet(
      [entry("a", "ice cream", "Cold dessert."), entry("b", "icecream", "Frozen treat.")],
      options,
    );
    expect(failures.get("b")).toContain("already the answer of a");
    expect(failures.has("a")).toBe(false);
  });

  it("fails a hint holding the answer, its plural or a word of the same root", () => {
    const { failures } = verifyAnagramSet(
      [
        entry("a", "island", "An island in the sea."),
        entry("b", "bonfire", "A big outdoor fire."),
        entry("c", "teapot", "Pots of tea."),
        entry("d", "cheese", "Made from milk."),
      ],
      options,
    );
    expect([...failures.keys()].sort()).toEqual(["a", "b"]);
  });

  it("fails an answer that also spells a dictionary word unless the hint excludes it", () => {
    const bad = verifyAnagramSet([entry("a", "garden", "Beds and a lawn.")], options);
    expect(bad.failures.get("a")).toContain("danger");
    const excused = verifyAnagramSet(
      [entry("a", "garden", "Beds and a lawn, not danger.")],
      options,
    );
    expect(excused.failures.size).toBe(0);
    expect(excused.secondSolutions).toEqual([
      expect.objectContaining({ slug: "a", others: ["danger"], excused: true }),
    ]);
  });

  it("fails an answer in a crossword within seven days of its date only", () => {
    const crosswords = [{ daily: "2027-01-08", words: ["ISLAND"] }];
    const near = verifyAnagramSet([entry("a", "island", "Ground ringed by sea.", "2027-01-01")], {
      dictionary: [],
      crosswords,
    });
    expect(near.failures.get("a")).toContain("2027-01-08");
    const far = verifyAnagramSet([entry("a", "island", "Ground ringed by sea.", "2026-12-31")], {
      dictionary: [],
      crosswords,
    });
    expect(far.failures.size).toBe(0);
  });
});
