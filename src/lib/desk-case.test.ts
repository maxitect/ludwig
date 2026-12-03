import { describe, expect, it } from "vitest";
import { openReport } from "./desk-case";

const paragraphs = [
  { body: "facts", revealPosition: null, closesCase: false },
  { body: "cipher", revealPosition: 1, closesCase: false },
  { body: "statements", revealPosition: 2, closesCase: false },
  { body: "book", revealPosition: 3, closesCase: false },
  { body: "closed", revealPosition: null, closesCase: true },
];
const puzzles = [
  { puzzleId: "a", casePosition: 1 },
  { puzzleId: "b", casePosition: 2 },
  { puzzleId: "c", casePosition: 3 },
];
const read = (...ids: string[]) => openReport(paragraphs, puzzles, new Set(ids));

describe("openReport", () => {
  it("shows only the opening facts when nothing is solved, and the case is open", () => {
    expect(read()).toEqual({ report: ["facts"], closed: false });
  });

  it("reveals the paragraph of each solved puzzle and no other", () => {
    expect(read("b")).toEqual({ report: ["facts", "statements"], closed: false });
  });

  it("keeps the report in order whatever order the puzzles were solved in", () => {
    expect(read("c", "a")).toEqual({ report: ["facts", "cipher", "book"], closed: false });
  });

  it("closes the case, with its closing paragraph, once every puzzle is solved", () => {
    expect(read("c", "b", "a")).toEqual({ report: ["facts", "cipher", "statements", "book", "closed"], closed: true });
  });

  it("ignores solves of other puzzles", () => {
    expect(read("x", "y")).toEqual({ report: ["facts"], closed: false });
  });

  it("never closes a case with no puzzles", () => {
    expect(openReport(paragraphs, [], new Set()).closed).toBe(false);
  });
});
