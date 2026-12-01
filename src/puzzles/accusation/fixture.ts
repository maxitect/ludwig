import { KINDS, type Content, type Payload, type Solution } from "./schema";

/** Test content: the answer is Dunn, the cord, at eight. Never seeded. */
export const fixtureContent: Content = {
  brief: "Three names, five means, five hours. Only one of each holds.",
  options: {
    who: ["Pell", "Marsh", "Dunn", "Crane", "Ives"],
    how: ["The poker", "The cord", "The glass", "The knife", "The pillow"],
    when: ["Six", "Seven", "Eight", "Nine", "Ten"],
  },
  facts: [
    {
      sentence: "Pell and Marsh were in the bar until closing.",
      source: { typeKey: "anagram", slug: "step-1" },
      eliminates: ["Pell", "Marsh", "The poker"],
    },
    {
      sentence: "Nothing in the room was cut or broken, and the clock stopped after six.",
      source: { typeKey: "anagram", slug: "step-2" },
      eliminates: ["Crane", "The knife", "The glass", "Six"],
    },
    {
      sentence: "Ives was seen leaving, and the bed was never touched.",
      source: { typeKey: "anagram", slug: "step-3" },
      eliminates: ["Ives", "The pillow", "Seven", "Nine"],
    },
    {
      sentence: "The night porter locked the corridor at ten.",
      source: { typeKey: "anagram", slug: "step-3" },
      eliminates: ["Ten"],
    },
  ],
};

export const fixturePlacements = {
  self: { volume: "fixture", volumePosition: 4 },
  sources: new Map([
    ["anagram/step-1", { volume: "fixture", volumePosition: 1 }],
    ["anagram/step-2", { volume: "fixture", volumePosition: 2 }],
    ["anagram/step-3", { volume: "fixture", volumePosition: 3 }],
  ]),
};

export const fixtureAuthoring = {
  placement: fixturePlacements.self,
  find: (typeKey: string, slug: string) =>
    fixturePlacements.sources.get(`${typeKey}/${slug}`),
};

/** The payload and solution `load` and `loadSolution` would build for `content`, with ids `kind:label`. */
export function worldOf(content: Content): {
  payload: Payload;
  solution: Solution;
  id: (label: string) => string;
} {
  const id = (label: string) => `id:${label}`;
  return {
    id,
    payload: {
      brief: content.brief,
      options: KINDS.flatMap((kind) =>
        content.options[kind].map((label) => ({ id: id(label), kind, label })),
      ),
    },
    solution: {
      summingUp: content.summingUp ?? null,
      facts: content.facts.map(({ sentence, eliminates }, position) => ({
        position,
        sentence,
        eliminatedOptionIds: eliminates.map(id),
      })),
    },
  };
}
