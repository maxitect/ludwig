/**
 * The Casebook as a book, without React or three.js: where it rests, which pages a rest shows, and what a turn between
 * two rests moves. On the desk a rest is a spread; at the easel, where one page is in frame, a rest is a page.
 */
export type BookView = "desk" | "easel";

/** A turn in progress: the rest it left and the one it heads for, how far it is (0 to 1), and how the leaf bends. */
export type Motion = {
  from: number;
  to: number;
  q: number;
  started: number;
  dragging: boolean;
  bend: number;
  corner: number;
};

export const TURN_MS = 620;
/** A drag released short of this share of the turn falls back. */
export const FALL_BACK = 0.4;

export const restMotion = (at: number): Motion => ({ from: at, to: at, q: 0, started: 0, dragging: false, bend: 0, corner: 0 });

export const stopCount = (view: BookView, pages: number) => (view === "desk" ? Math.ceil(pages / 2) : pages);

export const spreadOf = (view: BookView, stop: number) => (view === "desk" ? stop : Math.floor(stop / 2));

export const stopOfPage = (view: BookView, page: number) => (view === "desk" ? Math.floor(page / 2) : page);

/** The pages a rest shows: the spread's two on the desk, the one page at the easel. */
export const pagesOf = (view: BookView, stop: number) => (view === "desk" ? [2 * stop, 2 * stop + 1] : [stop]);

/** The page a settled rest is named after in the URL: the spread's first page on the desk, the page at the easel. */
export const namedPage = (view: BookView, stop: number, pages: number) => Math.min(pages - 1, view === "desk" ? 2 * stop : stop);

/** The pages kept painted around a rest: its spread and the spreads either side, so a turn either way is ready. */
export function paintedAround(view: BookView, stop: number, pages: number) {
  const spread = spreadOf(view, stop);
  const out: number[] = [];
  for (let page = 2 * spread - 2; page <= 2 * spread + 3; page++) if (page >= 0 && page < pages) out.push(page);
  return out;
}

/**
 * What moves between two neighbouring rests. A leaf turns between spreads `spread` and `spread + 1`: `p` runs from 0
 * (the leaf on the recto) to 1 (on the verso); at the easel a step within a spread only slides the book.
 */
export function turnOf(view: BookView, from: number, to: number) {
  const [a, b] = [spreadOf(view, from), spreadOf(view, to)];
  if (a === b) return { kind: "slide" as const, spread: a, p: [0, 0] as const };
  const spread = Math.min(a, b);
  return { kind: "leaf" as const, spread, p: [a === spread ? 0 : 1, b === spread ? 0 : 1] as const };
}

/** The pages a leaf turn between `spread` and the next shows: the two that stay, and the leaf's two faces. */
export const leafPages = (spread: number) => ({
  left: 2 * spread,
  right: 2 * spread + 3,
  front: 2 * spread + 1,
  back: 2 * spread + 2,
});
