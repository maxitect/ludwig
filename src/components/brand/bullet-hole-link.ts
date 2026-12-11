export const BULLET_HOLE_TYPE = "bullet-hole";

/** Spread on a `Link` to start the bullet-hole transition; the attribute marks the clicks worth measuring. */
export const bulletHoleLink = {
  transitionTypes: [BULLET_HOLE_TYPE],
  "data-bullet-hole": true,
};
