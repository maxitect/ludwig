import { describe, expect, it } from "vitest";
import { brokenClues, check } from "./check";
import type { Answer, Payload, Solution } from "./schema";

const worker = (
  id: string,
  intended: [Payload["workers"][number]["squares"][number]["file"], number],
  final: [Payload["workers"][number]["squares"][number]["file"], number],
) => ({
  id,
  name: id,
  squares: [
    { phase: "intended" as const, file: intended[0], rank: intended[1] },
    { phase: "final" as const, file: final[0], rank: final[1] },
  ],
});

const payload: Payload = {
  brief: "Marty was found in **B3**. The rota had him in **A1**.",
  victimWorkerId: "Marty",
  workers: [
    worker("Marty", ["a", 1], ["b", 3]),
    worker("Gary", ["a", 2], ["a", 1]),
    worker("Ojay", ["b", 2], ["a", 2]),
    worker("Stefan", ["b", 3], ["b", 2]),
    worker("Zara", ["c", 3], ["c", 3]),
  ],
  clues: [
    {
      position: 0,
      displayText: "Only neighbours swap",
      kind: "adjacent_only",
      speakerWorkerId: null,
    },
    {
      position: 1,
      displayText: "At most three",
      kind: "max_swaps",
      maxSwaps: 3,
      speakerWorkerId: null,
    },
  ],
};
const swaps: Answer["swaps"] = [
  { workerAId: "Marty", workerBId: "Gary" },
  { workerAId: "Marty", workerBId: "Ojay" },
  { workerAId: "Marty", workerBId: "Stefan" },
];
const excuses = [
  "Marty wanted the quiet corner.",
  "Marty said the stair made him dizzy.",
  "Marty offered to cover the last zone.",
];
const solution: Solution = {
  instigatorWorkerId: "Marty",
  swaps: swaps.map((swap, index) => ({ ...swap, excuse: excuses[index] })),
};
const answer: Answer = { swaps, instigatorWorkerId: "Marty" };

describe("rota check", () => {
  it("accepts the correct answer and returns the forward timeline", () => {
    const result = check(payload, solution, answer);
    expect(result.correct).toBe(true);
    expect(result.epilogue).toEqual([
      "Step 1: Marty and Gary swap. Marty wanted the quiet corner. Marty is now 2 zones from B3.",
      "Step 2: Marty and Ojay swap. Marty said the stair made him dizzy. Marty is now one zone from B3.",
      "Step 3: Marty and Stefan swap. Marty offered to cover the last zone. Marty is now on B3.",
      "Marty insisted on the first swap. From there, every favour fell the way Marty needed it.",
    ]);
  });

  it("rejects the other first-swap worker even with the right sequence, and says nothing more", () => {
    const result = check(payload, solution, {
      ...answer,
      instigatorWorkerId: "Gary",
    });
    expect(result).toEqual({ correct: false });
    expect(result).not.toHaveProperty("epilogue");
  });

  it("counts posts, not zones, on a trail step", () => {
    const { epilogue } = check(payload, solution, answer, true);
    expect(epilogue?.[0]).toMatch(/Marty is now 2 posts from B3\.$/);
    expect(epilogue?.[1]).toMatch(/Marty is now one post from B3\.$/);
    expect(epilogue?.join(" ")).not.toMatch(/zones? from/);
    expect(epilogue?.at(-1)).toBe(
      "Marty insisted on the first swap. From there, every change fell the way Marty needed it.",
    );
  });

  it("returns no epilogue for a wrong sequence", () => {
    const wrong = check(payload, solution, { ...answer, swaps: swaps.slice(0, 2) });
    expect(wrong.correct).toBe(false);
    expect(wrong).not.toHaveProperty("epilogue");
  });

  it("rejects a sequence that misses the final state", () => {
    expect(
      check(payload, solution, { ...answer, swaps: swaps.slice(0, 2) }),
    ).toEqual({ correct: false });
  });

  it("rejects a sequence that breaks a clue", () => {
    const farApart = [
      { workerAId: "Marty", workerBId: "Stefan" },
      { workerAId: "Stefan", workerBId: "Gary" },
      { workerAId: "Stefan", workerBId: "Ojay" },
    ];
    expect(
      check({ ...payload, clues: [] }, solution, {
        ...answer,
        swaps: farApart,
      }),
    ).toMatchObject({ correct: true });
    expect(check(payload, solution, { ...answer, swaps: farApart })).toEqual({
      correct: false,
      violatedClue: 0,
    });
    expect(
      brokenClues(payload, farApart).map(({ displayText }) => displayText),
    ).toEqual(["Only neighbours swap"]);
    expect(brokenClues(payload, swaps)).toEqual([]);
  });

  it("names a broken clue from the payload and answer alone, so the result shape never hints at the solution", () => {
    const farApart = [
      { workerAId: "Marty", workerBId: "Stefan" },
      { workerAId: "Stefan", workerBId: "Gary" },
    ];
    const results = [
      check(payload, solution, { ...answer, swaps: farApart }),
      check(
        payload,
        { ...solution, instigatorWorkerId: "Gary" },
        { ...answer, swaps: farApart },
      ),
    ];
    for (const result of results) {
      expect(Object.keys(result)).toEqual(["correct", "violatedClue"]);
      expect(result).toEqual({ correct: false, violatedClue: 0 });
    }
  });

  it("rejects a longer sequence padded with an undo pair", () => {
    const unconstrained = { ...payload, clues: [] };
    const padded = [
      swaps[0],
      { workerAId: "Stefan", workerBId: "Zara" },
      { workerAId: "Stefan", workerBId: "Zara" },
      ...swaps.slice(1),
    ];
    expect(check(unconstrained, solution, answer)).toMatchObject({
      correct: true,
    });
    expect(
      check(unconstrained, solution, { ...answer, swaps: padded }),
    ).toEqual({ correct: false });
  });

  it("rejects a swap of a worker with itself", () => {
    const selfSwap = [{ workerAId: "Zara", workerBId: "Zara" }, ...swaps];
    expect(
      check(
        { ...payload, clues: [] },
        solution,
        { ...answer, swaps: selfSwap },
      ),
    ).toEqual({ correct: false });
  });

  it("rejects an empty sequence and unknown workers", () => {
    expect(check(payload, solution, { ...answer, swaps: [] })).toEqual({
      correct: false,
    });
    expect(
      check(payload, solution, {
        ...answer,
        swaps: [{ workerAId: "Marty", workerBId: "Nobody" }],
      }),
    ).toEqual({ correct: false });
  });
});
