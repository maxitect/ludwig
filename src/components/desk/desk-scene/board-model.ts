import type { Desk, Drawers } from "./model";

/** Whether the easel's camera is at the plan chest (lowered to its drawers, looking into one, or down on its top). */
export const atChest = (drawers: Pick<Drawers, "view" | "open">) => drawers.view === "drawers" || drawers.open !== null;

/** Cards pinned on one board (two columns by three rows); a group with more is shown a board at a time. */
export const PER_BOARD = 6;

/** Which group is on the board, which board of it, and which card (its index in the group) is held. */
export type BoardState = { group: number; page: number; held: number | null; sizes: number[] };

export type BoardAction =
  | { type: "show"; group: number }
  | { type: "turn"; by: 1 | -1 }
  | { type: "take"; card: number; group?: number }
  | { type: "next" }
  | { type: "previous" }
  | { type: "putBack" }
  | { type: "deal"; sizes: number[] };

export const pagesOf = (size: number) => Math.max(1, Math.ceil(size / PER_BOARD));

/** The cards of the group's current board, as indexes into the group. */
export function boardCards(state: Pick<BoardState, "page" | "group" | "sizes">) {
  const size = state.sizes[state.group] ?? 0;
  const first = state.page * PER_BOARD;
  return Array.from({ length: Math.max(0, Math.min(PER_BOARD, size - first)) }, (_, i) => first + i);
}

export const sizesOf = (desk: Pick<Desk, "piles">) => desk.piles.map((pile) => pile.sheets.length);

export const initialBoard = (desk: Pick<Desk, "piles">): BoardState => ({
  group: 0,
  page: 0,
  held: null,
  sizes: sizesOf(desk),
});

const pageOf = (card: number) => Math.floor(card / PER_BOARD);

/**
 * Show a group's first board, turn its boards, take a card off (the board turns to the card's), browse the held
 * card's group a card at a time (stopping at the ends), put the card back, and deal again when the desk's piles change.
 */
export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  const size = state.sizes[state.group] ?? 0;
  const hold = (card: number): BoardState =>
    card < 0 || card >= size || card === state.held ? state : { ...state, held: card, page: pageOf(card) };
  switch (action.type) {
    case "deal": {
      if (action.sizes.join() === state.sizes.join()) return state;
      return { group: state.group < action.sizes.length ? state.group : 0, page: 0, held: null, sizes: action.sizes };
    }
    case "show":
      if (action.group < 0 || action.group >= state.sizes.length) return state;
      if (action.group === state.group && state.held === null && state.page === 0) return state;
      return { ...state, group: action.group, page: 0, held: null };
    case "turn": {
      const page = state.page + action.by;
      if (page < 0 || page >= pagesOf(size)) return state;
      return { ...state, page, held: null };
    }
    case "take": {
      const group = action.group ?? state.group;
      if (group !== state.group) {
        if (group < 0 || group >= state.sizes.length) return state;
        if (action.card < 0 || action.card >= state.sizes[group]) return state;
        return { ...state, group, held: action.card, page: pageOf(action.card) };
      }
      return hold(action.card);
    }
    case "next":
      return state.held === null ? state : hold(state.held + 1);
    case "previous":
      return state.held === null ? state : hold(state.held - 1);
    case "putBack":
      return state.held === null ? state : { ...state, held: null };
  }
}
