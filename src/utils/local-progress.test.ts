// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearProgress,
  readAllProgress,
  readPendingTaps,
  writePendingTaps,
  writeProgress,
} from "./local-progress";

const puzzleId = "8b080c63-b083-4de6-8fcf-66189c57a73e";
const entry = JSON.stringify({
  typeKey: "anagram",
  state: { answer: "abc" },
  startedAt: 1,
});

beforeEach(() => localStorage.clear());

describe("readAllProgress", () => {
  it("returns valid entries and discards a key that is not a puzzle id", async () => {
    localStorage.setItem(`ludwig:progress:${puzzleId}`, entry);
    localStorage.setItem("ludwig:progress:not-a-uuid", entry);
    expect((await readAllProgress()).map((item) => item.puzzleId)).toEqual([
      puzzleId,
    ]);
    expect(localStorage.getItem("ludwig:progress:not-a-uuid")).toBeNull();
  });
});

describe("work kept on the device", () => {
  beforeEach(() => localStorage.clear());

  it("is sent as an age, and stays marked as carried on from the account", async () => {
    writeProgress(puzzleId, "sudoku", { cells: [] }, { continued: true });
    writeProgress(puzzleId, "sudoku", { cells: [] });
    const [item] = await readAllProgress();
    expect(item.continued).toBe(true);
    expect(item.savedAgoMs).toBeGreaterThanOrEqual(0);
    expect(item).not.toHaveProperty("savedAt");
  });

  it("holds spots tapped offline until there are none", () => {
    writePendingTaps(puzzleId, [{ x: 1, y: 2 }]);
    clearProgress(puzzleId);
    expect(readPendingTaps(puzzleId)).toEqual([{ x: 1, y: 2 }]);
    writePendingTaps(puzzleId, []);
    expect(localStorage.length).toBe(0);
  });
});
