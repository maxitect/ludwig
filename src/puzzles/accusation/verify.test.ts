import { describe, expect, it } from "vitest";
import { fixtureAuthoring, fixtureContent } from "./fixture";
import { contentSchema, type Content } from "./schema";
import { verifyAccusation } from "./verify";

const withFacts = (facts: Content["facts"]): Content => ({
  ...fixtureContent,
  facts,
});
const [one, two, three, four] = fixtureContent.facts;

describe("verifyAccusation", () => {
  it("accepts the fixture", () => {
    expect(() =>
      verifyAccusation(contentSchema.parse(fixtureContent), fixtureAuthoring),
    ).not.toThrow();
  });

  it("rejects two surviving options", () => {
    const loose = withFacts([
      { ...one, eliminates: ["Marsh", "The poker"] },
      two,
      three,
      four,
    ]);
    expect(() => verifyAccusation(loose, fixtureAuthoring)).toThrow(
      /exactly one who option must survive: 2 do \(Pell, Dunn\)/,
    );
  });

  it("rejects none surviving", () => {
    const over = withFacts([
      one,
      two,
      { ...three, eliminates: [...three.eliminates, "Dunn"] },
      four,
    ]);
    expect(() => verifyAccusation(over, fixtureAuthoring)).toThrow(
      /exactly one who option must survive: none does/,
    );
  });

  it("rejects a kind settled by one fact alone", () => {
    const alone = withFacts([
      { ...one, eliminates: ["Pell", "Marsh", "Crane", "Ives"] },
      two,
      three,
      four,
    ]);
    expect(() => verifyAccusation(alone, fixtureAuthoring)).toThrow(
      /fact 1 alone settles who/,
    );
  });

  it("rejects a kind removed by only one fact", () => {
    const single = withFacts([
      { ...one, eliminates: ["Pell", "Marsh"] },
      { ...two, eliminates: ["Crane", "The poker", "The knife", "The glass", "The pillow", "Six"] },
      { ...three, eliminates: ["Ives", "Seven", "Nine"] },
      four,
    ]);
    expect(() => verifyAccusation(single, fixtureAuthoring)).toThrow(
      /how options must be removed by at least two different facts/,
    );
  });

  it("rejects a source outside the volume", () => {
    const outside = {
      ...fixtureAuthoring,
      find: (typeKey: string, slug: string) =>
        slug === "step-2"
          ? { volume: "elsewhere", volumePosition: 1 }
          : fixtureAuthoring.find(typeKey, slug),
    };
    expect(() => verifyAccusation(fixtureContent, outside)).toThrow(
      /fact 2 source anagram\/step-2 must be in the same volume/,
    );
  });

  it("rejects a source at the accusation's position or later, or unknown", () => {
    const later = {
      ...fixtureAuthoring,
      find: () => ({ volume: "fixture", volumePosition: 4 }),
    };
    expect(() => verifyAccusation(fixtureContent, later)).toThrow(
      /lower volume position/,
    );
    expect(() =>
      verifyAccusation(fixtureContent, { ...fixtureAuthoring, find: () => undefined }),
    ).toThrow(/is not a content file/);
  });

  it("rejects a fact that eliminates one option twice", () => {
    expect(() =>
      verifyAccusation(
        withFacts([
          { ...one, eliminates: [...one.eliminates, "Pell"] },
          two,
          three,
          four,
        ]),
        fixtureAuthoring,
      ),
    ).toThrow(/fact 1 eliminates an option more than once/);
  });

  it("rejects an unknown elimination and duplicate labels", () => {
    expect(() =>
      verifyAccusation(
        withFacts([{ ...one, eliminates: ["Nobody"] }, two, three, four]),
        fixtureAuthoring,
      ),
    ).toThrow(/unknown option "Nobody"/);
    expect(() =>
      verifyAccusation(
        {
          ...fixtureContent,
          options: { ...fixtureContent.options, how: ["Pell", "A", "B"] },
        },
        fixtureAuthoring,
      ),
    ).toThrow(/unique/);
  });

  it("is rejected by the schema with fewer than three options of a kind", () => {
    expect(
      contentSchema.safeParse({
        ...fixtureContent,
        options: { ...fixtureContent.options, when: ["Six", "Seven"] },
      }).success,
    ).toBe(false);
  });
});
