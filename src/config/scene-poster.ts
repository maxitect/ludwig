/**
 * The holding posters' render sizes in CSS px (`scripts/dev/make-scene-posters.mts`, T284). Both scenes frame to the
 * height at every hero shape, so a poster wider than any hero lines up with the scene when it fills the framed height
 * and is centred. The easel's shot is framed above the hero's control band (`clear`): its poster is rendered with a band
 * taller than any hero's, and fills the hero's framed height, the rest running on below as the scene's view does.
 */
export const POSTER = {
  desk: { width: 2160, height: 720, clear: 0 },
  easel: { width: 760, height: 1000, clear: 280 },
} as const;

/**
 * The canvases the open book's stills are cut from (no control band). The book's distance from the camera follows its
 * fit, and its perspective with it, so each still is cut where its heroes fit: the desk's and the easel's wide enough
 * that the book fits the height (every desk hero, and tablets at the easel), `phone` a phone's shape, where the page
 * fits the width (its recto runs off the frame, as on a phone).
 */
export const BOOK_REFERENCE = {
  desk: { width: 1600, height: 800 },
  easel: { width: 2000, height: 1000 },
  phone: { width: 600, height: 1200 },
} as const;
