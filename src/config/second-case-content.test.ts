import { describe, expect, it } from "vitest";
import { content as maze } from "../../content/cctv-maze/after-hours";
import { desk } from "../../content/desk";
import { content as gears, meta as orrery } from "../../content/gears/the-orrery";
import { deriveSeen } from "../puzzles/cctv-maze/derive";
import { shortestUnseenPaths } from "../puzzles/cctv-maze/engine";
import { isWheelTrain } from "../puzzles/gears/wording";
import { SECOND_CASE_DATE } from "./second-case";

const STAND_IN = "The rest of this report has not been written up.";

/** The top right square of the plan, as the maze's brief says. */
const FRONT_HALL = { row: 0, col: maze.cols - 1 };

const sameCell = (a: { row: number; col: number }, b: { row: number; col: number }) => a.row === b.row && a.col === b.col;

describe("the second case", () => {
  it("has no unseen way from the front hall to the exit, from a square no camera sees", () => {
    const seen = deriveSeen(maze);
    expect(seen.some((cell) => sameCell(cell, FRONT_HALL))).toBe(false);
    expect(shortestUnseenPaths({ ...maze, startRow: FRONT_HALL.row, startCol: FRONT_HALL.col }, seen).count).toBe(0);
  });

  it("has only the one unseen way from the start: barring any square on it leaves none", () => {
    const seen = deriveSeen(maze);
    const { path } = shortestUnseenPaths(maze, seen);
    for (const cell of path!.slice(1, -1)) {
      expect(shortestUnseenPaths(maze, [...seen, cell]).count).toBe(0);
    }
  });

  it("words its gear puzzle for a train of wheels, which has no swaps to explain", () => {
    expect(isWheelTrain(orrery.slug)).toBe(true);
    expect(gears.maxAdjustments).toBe(0);
  });

  it("is not dated while its closing paragraph is the stand-in", () => {
    const report = desk.caseFiles.find(({ slug }) => slug === "the-missing-moon")!.report;
    const unfinished = report.some((paragraph) => typeof paragraph !== "string" && paragraph.body === STAND_IN);
    expect(unfinished && SECOND_CASE_DATE !== null).toBe(false);
  });
});
