import { describe, expect, it } from "vitest";
import { leafPages, namedPage, pagesOf, paintedAround, stopCount, stopOfPage, turnOf } from "./book-model";

describe("the book's rests", () => {
  it("counts a spread per rest on the desk and a page per rest at the easel", () => {
    expect(stopCount("desk", 10)).toBe(5);
    expect(stopCount("easel", 10)).toBe(10);
    expect(pagesOf("desk", 2)).toEqual([4, 5]);
    expect(pagesOf("easel", 5)).toEqual([5]);
    expect(stopOfPage("desk", 5)).toBe(2);
    expect(stopOfPage("easel", 5)).toBe(5);
  });

  it("names a desk spread by its recto, except the title spread", () => {
    expect(namedPage("desk", 0, 8)).toBe(0);
    expect(namedPage("desk", 2, 8)).toBe(4);
    expect(namedPage("easel", 3, 8)).toBe(3);
  });

  it("keeps the spreads either side painted", () => {
    expect(paintedAround("desk", 0, 8)).toEqual([0, 1, 2, 3]);
    expect(paintedAround("desk", 2, 8)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(paintedAround("easel", 3, 6)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe("a turn", () => {
  it("turns a leaf between spreads and slides within one at the easel", () => {
    expect(turnOf("desk", 1, 2)).toEqual({ kind: "leaf", spread: 1, p: [0, 1] });
    expect(turnOf("desk", 2, 1)).toEqual({ kind: "leaf", spread: 1, p: [1, 0] });
    expect(turnOf("easel", 0, 1).kind).toBe("slide");
    expect(turnOf("easel", 1, 2)).toEqual({ kind: "leaf", spread: 0, p: [0, 1] });
  });

  it("shows the spread's verso and the next spread's recto under the leaf", () => {
    expect(leafPages(1)).toEqual({ left: 2, right: 5, front: 3, back: 4 });
  });
});
