import { describe, expect, it } from "vitest";
import { boardCards, boardReducer, initialBoard, pagesOf, PER_BOARD, type BoardState } from "./board-model";
import { sizesOf } from "./model";

const start: BoardState = { group: 0, page: 0, held: null, sizes: [8, 2, 0] };

describe("the drawing board", () => {
  it("starts on the first group's first board, from the desk's piles", () => {
    const desk = { piles: [3, 1].map((n) => ({ sheets: Array.from({ length: n }) })) } as Parameters<typeof initialBoard>[0];
    expect(initialBoard(desk)).toEqual({ group: 0, page: 0, held: null, sizes: [3, 1] });
  });

  it("pins six cards to a board and the rest to the next", () => {
    expect(PER_BOARD).toBe(6);
    expect(pagesOf(0)).toBe(1);
    expect(pagesOf(6)).toBe(1);
    expect(pagesOf(7)).toBe(2);
    expect(boardCards(start)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(boardCards({ ...start, page: 1 })).toEqual([6, 7]);
    expect(boardCards({ ...start, group: 1 })).toEqual([0, 1]);
  });

  it("shows another group's first board with nothing held, and ignores a group it does not have", () => {
    const held = boardReducer(start, { type: "take", card: 7 });
    expect(boardReducer(held, { type: "show", group: 1 })).toMatchObject({ group: 1, page: 0, held: null });
    expect(boardReducer(start, { type: "show", group: 0 })).toBe(start);
    expect(boardReducer(start, { type: "show", group: 3 })).toBe(start);
  });

  it("turns the boards of a group and stops at the ends", () => {
    const second = boardReducer(start, { type: "turn", by: 1 });
    expect(second).toMatchObject({ page: 1, held: null });
    expect(boardReducer(second, { type: "turn", by: 1 })).toBe(second);
    expect(boardReducer(start, { type: "turn", by: -1 })).toBe(start);
  });

  it("takes a card, from this group or another, and turns to its board", () => {
    expect(boardReducer(start, { type: "take", card: 2 })).toMatchObject({ held: 2, page: 0 });
    expect(boardReducer(start, { type: "take", card: 6 })).toMatchObject({ held: 6, page: 1 });
    expect(boardReducer(start, { type: "take", group: 1, card: 1 })).toMatchObject({ group: 1, held: 1, page: 0 });
    expect(boardReducer(start, { type: "take", card: 8 })).toBe(start);
    expect(boardReducer(start, { type: "take", group: 2, card: 0 })).toBe(start);
  });

  it("browses the held card's group a card at a time across boards, without wrapping", () => {
    let state = boardReducer(start, { type: "take", card: 5 });
    state = boardReducer(state, { type: "next" });
    expect(state).toMatchObject({ held: 6, page: 1 });
    state = boardReducer(state, { type: "next" });
    expect(boardReducer(state, { type: "next" })).toBe(state);
    state = boardReducer(state, { type: "previous" });
    state = boardReducer(state, { type: "previous" });
    expect(state).toMatchObject({ held: 5, page: 0 });
    expect(boardReducer(start, { type: "next" })).toBe(start);
  });

  it("puts the card back and keeps its board", () => {
    const held = boardReducer(start, { type: "take", card: 7 });
    expect(boardReducer(held, { type: "putBack" })).toMatchObject({ held: null, page: 1, group: 0 });
    expect(boardReducer(start, { type: "putBack" })).toBe(start);
  });

  /** LUDWIG-4: the hero keeps its state while the server re-reads the desk under it. */
  it("never names a card its group lacks after the desk's piles change under it", () => {
    const deskOf = (...sizes: number[]) =>
      ({ piles: sizes.map((n) => ({ sheets: Array.from({ length: n }, (_, i) => i) })) }) as unknown as Parameters<typeof initialBoard>[0];
    const before = deskOf(5, 2, 6);
    const after = deskOf(1, 5, 2, 6);
    const held = boardReducer(initialBoard(before), { type: "take", card: 3 });
    const dealt = boardReducer(held, { type: "deal", sizes: sizesOf(after) });
    expect(boardCards(dealt).map((card) => after.piles[dealt.group].sheets[card])).toEqual([0]);
    expect(dealt).toMatchObject({ group: 0, page: 0, held: null });
  });

  it("deals a shorter desk back to a group it still has, and leaves an unchanged one alone", () => {
    const last = boardReducer(start, { type: "show", group: 2 });
    expect(boardReducer(last, { type: "deal", sizes: [4] })).toEqual({ group: 0, page: 0, held: null, sizes: [4] });
    expect(boardReducer(last, { type: "deal", sizes: [8, 2, 0] })).toBe(last);
  });
});
