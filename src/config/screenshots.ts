/** The pictures in the install sheet: captured by `scripts/dev/make-screenshots.ts`, listed by the manifest. */
export const SCREENSHOTS = [
  { name: "collection-narrow", path: "/puzzles", form_factor: "narrow", width: 390, height: 844, scale: 2, label: "The Collection" },
  { name: "solve-narrow", path: "/puzzles/reverse-chess/four-steps", form_factor: "narrow", width: 390, height: 844, scale: 2, label: "Solving a puzzle" },
  { name: "collection-wide", path: "/puzzles", form_factor: "wide", width: 1280, height: 800, scale: 1, label: "The Collection" },
  { name: "solve-wide", path: "/puzzles/reverse-chess/four-steps", form_factor: "wide", width: 1280, height: 800, scale: 1, label: "Solving a puzzle" },
] as const;
