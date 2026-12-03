import { describe, expect, it } from "vitest";
import { verifyAnagramSet } from "./verify-set";

const entry = (
  slug: string,
  answer: string,
  definitionHint: string,
  daily?: string,
  title = `Title ${slug}`,
) => ({
  slug,
  daily,
  title,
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
        entry("c", "cheese", "Made from milk."),
      ],
      options,
    );
    expect([...failures.keys()].sort()).toEqual(["a", "b"]);
  });

  it("fails a hint holding one half of a compound answer, or a word built on it", () => {
    const { failures } = verifyAnagramSet(
      [
        entry("a", "sunflower", "It turns to face the sun."),
        entry("b", "keyboard", "Rows of keys."),
        entry("c", "blackbird", "A songbird with a yellow beak."),
        entry("d", "peppermint", "A minty sweet."),
        entry("e", "bother", "It gives her trouble."),
      ],
      {
        dictionary: ["sun", "flower", "key", "board", "black", "bird", "pepper", "mint", "her"],
        crosswords: [],
      },
    );
    expect([...failures.keys()].sort()).toEqual(["a", "b", "c", "d"]);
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

  it("fails a title that gives the answer away, like a hint", () => {
    const { failures } = verifyAnagramSet(
      [
        entry("a", "sunflower", "A tall yellow bloom.", undefined, "Sun Seeker"),
        entry("b", "island", "Ground ringed by sea.", undefined, "Islands Apart"),
        entry("c", "bonfire", "A big outdoor blaze.", undefined, "Fireside"),
        entry("d", "garden", "Beds and a lawn, not danger.", undefined, "Gardener's World"),
        entry("e", "silver", "A bright metal.", undefined, "Second Place"),
      ],
      { dictionary: ["garden", "danger", "silver", "sun", "flower", "bon", "fire"], crosswords: [] },
    );
    expect([...failures.keys()].sort()).toEqual(["a", "b", "c", "d"]);
    expect(failures.get("a")).toContain('title contains "sun"');
  });

  it("fails a repeated title, ignoring case", () => {
    const { failures } = verifyAnagramSet(
      [
        entry("a", "silver", "A bright metal.", undefined, "Night Light"),
        entry("b", "island", "Ground ringed by sea.", undefined, "night light"),
      ],
      options,
    );
    expect(failures.get("b")).toContain('title "night light" is already the title of a');
    expect(failures.has("a")).toBe(false);
  });

  it("fails a British spelling whose American one uses the same letters", () => {
    const bad = verifyAnagramSet([entry("a", "theatre", "A stage and a curtain.")], options);
    expect(bad.failures.get("a")).toContain("theater");
    const fine = verifyAnagramSet([entry("a", "harbour", "A port for boats.")], options);
    expect(fine.failures.size).toBe(0);
  });

  it("lists the answers longer than every dictionary word as unchecked", () => {
    const { unchecked } = verifyAnagramSet(
      [entry("a", "silver", "A bright metal."), entry("b", "lighthouse", "A beam for ships.")],
      options,
    );
    expect(unchecked).toEqual(["lighthouse"]);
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
