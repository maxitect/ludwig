// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkProgress,
  clearProgress,
  readAllProgress,
  readPendingTaps,
  readTakenOver,
  recordTakenOver,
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

describe("checkProgress", () => {
  const key = `ludwig:progress:${puzzleId}`;

  it("removes an entry its type's schema refuses", async () => {
    localStorage.setItem(key, entry.replace('"abc"', "5"));
    expect(await checkProgress(puzzleId)).toEqual({ status: "invalid" });
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("judges what is stored once the schemas are here, not what they were loaded for", async () => {
    localStorage.setItem(key, entry.replace('"abc"', "5"));
    const checked = checkProgress(puzzleId);
    localStorage.setItem(key, entry);
    expect(await checked).toMatchObject({ status: "valid", entry: { state: { answer: "abc" } } });
    expect(localStorage.getItem(key)).toBe(entry);
  });

  it.each(["@/puzzles/attempt-schemas", "@/lib/forms/local-progress"])("removes nothing when %s fails to load", async (path) => {
    vi.resetModules();
    vi.doMock(path, () => {
      throw new Error("Failed to load chunk");
    });
    try {
      const { checkProgress, readAllProgress, readProgress } = await import("./local-progress");
      localStorage.setItem(key, entry);
      expect(await checkProgress(puzzleId)).toEqual({ status: "unchecked" });
      expect(await readProgress(puzzleId)).toBeNull();
      expect((await readAllProgress().catch(() => [])).length).toBe(0);
      expect(localStorage.getItem(key)).toBe(entry);
    } finally {
      vi.doUnmock(path);
      vi.resetModules();
    }
  });

  it("refuses an entry whose own fields are the wrong type before anything reads them", async () => {
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(entry), sent: "x" }));
    expect(await checkProgress(puzzleId)).toEqual({ status: "missing" });
    expect(localStorage.getItem(key)).toBeNull();
  });
});

describe("work kept on the device", () => {
  it("remembers what it was carried on from when a saved copy adds to it", async () => {
    writeProgress(puzzleId, "anagram", { answer: "ab" }, { base: 5, sent: [{ answer: "a" }] });
    writeProgress(puzzleId, "anagram", { answer: "abc" });
    expect(await readAllProgress()).toMatchObject([{ base: 5, sent: [{ answer: "a" }], state: { answer: "abc" } }]);
  });

  it("is found by a page rendered from the save it replaced, and by no other", () => {
    recordTakenOver(puzzleId, { base: 5, savedAt: 9, state: { answer: "ab" } });
    expect(readTakenOver(puzzleId, 5)?.savedAt).toBe(9);
    expect(readTakenOver(puzzleId, 9)).toBeNull();
    expect(readTakenOver(puzzleId, null)).toBeNull();
  });

  it("holds spots tapped offline until there are none", () => {
    writePendingTaps(puzzleId, [{ x: 1, y: 2 }]);
    clearProgress(puzzleId);
    expect(readPendingTaps(puzzleId)).toEqual([{ x: 1, y: 2 }]);
    writePendingTaps(puzzleId, []);
    expect(localStorage.length).toBe(0);
  });
});
