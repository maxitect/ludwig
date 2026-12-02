import { describe, expect, it } from "vitest";
import { content as gear } from "../../../content/nonogram/blind-spot";
import { answerFromAttempt } from "./answer";
import { check } from "./check";
import { cluesOf } from "./derive";
import { answerSchema, type AttemptState, type Payload } from "./schema";
import { shadedCells } from "./verify";

const { rows, cols, caption } = gear;
const cells = shadedCells(gear);
const payload: Payload = { rows, cols, ...cluesOf(rows, cols, cells) };
const shaded = new Set(cells.map(({ row, col }) => `${row},${col}`));
const crossed = Array.from({ length: cols }, (_, col) => ({ row: 0, col })).find(
  ({ row, col }) => !shaded.has(`${row},${col}`),
);
const solved: AttemptState = {
  marks: [
    ...cells.map((cell) => ({ ...cell, mark: "fill" as const })),
    ...(crossed ? [{ ...crossed, mark: "cross" as const }] : []),
  ],
};

describe("answerFromAttempt", () => {
  it("is needed: the saved marks are not an answer as they stand", () => {
    expect(answerSchema.safeParse(solved).success).toBe(false);
  });

  it("turns the filled marks of a solved attempt into the answer that earns the caption", () => {
    const answer = answerSchema.parse(answerFromAttempt(solved));
    expect(answer.shaded).toHaveLength(cells.length);
    expect(check(payload, { cells, caption }, answer)).toEqual({
      correct: true,
      epilogue: caption,
    });
  });
});
