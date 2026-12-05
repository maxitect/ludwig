export const HEAT_WEEKS = 26;
export const SPARK_SOLVES = 10;
/** The Casebook charts need this many solves before they have anything to draw. */
export const CHARTS_MIN_SOLVES = 3;

/** A book page's printed area in CSS px: fixed, so a page's layout (and the solved list's pagination) never depends on the screen. */
export const PAGE_PX = { width: 380, height: 585 } as const;
/** Solved-list rows on one printed page: each row is one line, so the list paginates on the server. */
export const RECENT_ROWS_PER_PAGE = 8;
/** Type tiles on one printed page (three rows of two), so the types continue over pages as the solved list does. */
export const TYPES_PER_PAGE = 6;
