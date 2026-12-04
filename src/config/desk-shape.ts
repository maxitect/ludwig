/**
 * Which hero the Desk shows, by the viewport's shape: the easel where it is taller than wide, the desk otherwise (a
 * square gets the desk). The `board` and `scene` variants in `globals.css` use the same text.
 */
export const DESK_SHAPE = {
  portrait: "(aspect-ratio < 1/1)",
  landscape: "(aspect-ratio >= 1/1)",
} as const;
