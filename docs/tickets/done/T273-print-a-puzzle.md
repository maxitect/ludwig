---
id: T273
title: "Print a puzzle: a Print action on every type that can be solved on paper, one clean A4 page with the site's address on it"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5", "SPEC §6", "SPEC §7.7"]
skills: []
---

# T273: Print a puzzle

## Context

The owner asked for printables on 2026-12-18. A printed puzzle travels where a link does not (a kitchen table, a classroom, a relative who does not use a phone for puzzles). This ticket makes a single puzzle print well. T274 builds the pack page on top of it.

Read `src/components/puzzle/solve-chrome.tsx`, `src/components/puzzle/puzzle-menu.tsx`, `src/puzzles/registry.ts`, `src/app/globals.css`, `.claude/rules/design-system.md` and `.claude/rules/puzzles.md` first.

## Scope

**In**

### 1. Which types print

- A list `PRINTABLE_TYPES` in `src/config/`, holding the type keys that can be solved on paper from one printed page.
- Survey every type in `src/puzzles/` and put the result in the report as a table: type, prints or not, and why not. Expect the grid and word types to qualify (sudoku, futoshiki, kakuro, fillomino, nonogram, norinori, star-battle, sightlines, crossword, word-search, word-wheel, anagram, acrostic, logic-grid, the ciphers), and the types that need motion, a camera or a hidden reveal not to (the 3D and scene types, the gear types, the mazes).
- A type is in the list only if its printed page holds everything needed to solve it: the grid, every clue and the rules in one or two lines.

### 2. The printed page

- A print stylesheet (`@media print`) for the solve page. It hides the site header and footer, the consent banner, the timer, the on-screen keyboard, hints, Check and Reset, the solved footer, feedback links and anything decorative (grain, splats, stamps).
- **It prints the puzzle as set, not the player's work.** Entries, pencil marks, selection and error marks do not print. Givens do.
- One A4 portrait page per puzzle at default margins, and it must also fit US Letter. The grid is as large as the page allows; clue lists flow in columns under or beside it.
- Black ink on plain paper, using the design tokens, with no background fills that a browser would drop anyway. No rounded corners, as everywhere.
- A header line with the puzzle's title, type and difficulty, and a footer line with the puzzle's address on the site and "unofficial fan site for the BBC drama Ludwig". The address is where the solver checks their answer.
- **No answer is printed, ever.** Solutions never reach the client, and this changes nothing about that.

### 3. The action

- "Print" in `PuzzleMenu`, and a quiet text link in the solve chrome where the menu is not shown, on printable types only. It calls `window.print()`.
- Available signed in and signed out, before and after the solve.
- A new play event kind, `printed` (takes a puzzle), sent through `trackEvent` when the action is pressed: `EVENT_KINDS`, the `event_kinds` lookup row, the event schema and the admin Play page's counts. The lookup is seeded, so this should need no migration; if it does, say so in the report and set `migrations: true`.

### 4. Docs

- SPEC §4.5 for the action, §6 for the print rules, §7.7 for the `printed` event; `/privacy` if its list of events names each kind.

**Out**

- A page that prints several puzzles at once, and any search-facing page about printables (T274).
- Server-made PDFs. The browser's own print-to-PDF is the PDF.
- A printed answer sheet.

## Notes

- **Decision taken for this ticket:** the print view is the solve page under a print stylesheet, not a new route. A route per puzzle would add an ISR entry per puzzle (SPEC §7.7, Hobby limits).
- If a type draws on a canvas, it does not print reliably; leave it out of the list and say so in the survey.
- The touch layout pins the page to `100dvh` with `overflow: hidden`. The print stylesheet must undo that, or mobile browsers print a clipped page.
- Playwright can check print output: `page.emulateMedia({ media: "print" })` for screenshots and `page.pdf({ format: "A4" })` for a page count (Chromium only).

## Acceptance criteria

- [ ] **AC1**: Every type in `PRINTABLE_TYPES` prints one puzzle on one A4 page with its grid, clues, rules line, title and the site address, and none of the chrome.
  - _Verify (browser):_ an E2E spec loops over `PRINTABLE_TYPES`, opens one puzzle of each, and asserts `page.pdf({ format: "A4" })` has one page and that the header, timer, keyboard and Check button are not visible under `emulateMedia({ media: "print" })`. The report holds a print-media screenshot of each type.
- [ ] **AC2**: A half-solved puzzle prints as set.
  - _Verify (browser):_ enter values and pencil marks in a sudoku and letters in a crossword, emulate print, and expect givens visible and entries not.
- [ ] **AC3**: The page fits US Letter, and prints unclipped from the touch layout.
  - _Verify (browser):_ `page.pdf({ format: "Letter" })` has one page for the three densest types; the same check at a 390px touch viewport.
- [ ] **AC4**: Print shows only on printable types, and pressing it stores a `printed` event.
  - _Verify (browser):_ the menu of a sudoku has Print and the menu of a 3D type does not.
  - _Verify (db):_ a db test stores a `printed` event with a puzzle and rejects one without; `/admin/play` shows the count.
- [ ] **AC5**: No answer column is read by anything this ticket adds.
  - _Verify (cli):_ the existing solutions-never-reach-the-client tests pass, and the diff touches neither `load-solution.ts` nor `check.ts`.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
