---
id: T327
title: "Word wheel on one phone screen: our own on-screen keyboard and a layout like the crossword's, so the whole wheel, the word and the reply stay in view while typing (user, 2026-12-25)"
milestone: M6
epic: E11
depends_on: [T323]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §6.7"]
skills: []
---

# T327: Word wheel on one phone screen

## Context

T323 let the phone's own keyboard open on the word field. The user tried it on production on 25 December: it works, but the system keyboard takes so much of the screen that the wheel cannot be seen in full while typing. The user asked for what the crossword has: a designed keyboard and a screen where everything is in view.

T323 ruled the shared pad out ("the tiles are the pad"). This ticket replaces that decision.

## Scope

**In**

- Under `touch` (SPEC §6.7) the word wheel mounts the shared `PuzzleKeyboard` (`alpha` layout) in the bottom slot with `SolveSlot`, as `src/puzzles/crossword/solver.tsx` does. While the pad is in use, no tap opens the system keyboard.
- **One screen while playing.** The whole wheel, the word being built, the reply to the last word, the count of words found and the pad are all in view with no scrolling. The wheel takes the height that is left and its tiles scale with it, still at least 44px and never overlapping.
- The pad's action row carries Enter and a Found button with the count. Found opens a bottom `Sheet` with the rating, its thresholds and the found words, like the crossword's Clues. Delete is the pad's own key. Enter and Delete are not shown twice.
- Tiles still add their letter. Pad keys and tiles build the same word.
- Keys for letters that are not on the wheel are visibly unavailable and do nothing, so the pad shows what can be typed. If `PuzzleKeyboard` needs a prop for that, add one optional prop and leave every other type unchanged.
- "Use my device's keyboard" in the puzzle menu works here as it does elsewhere: with it on, the field takes the system keyboard, as T323 left it.
- A physical key hides the pad, and a tap on the word brings it back, as on the crossword.
- SPEC §4.5 (a short passage on the word wheel in solve mode) and the word wheel sentence in §6.7 "Touch input".

**Out**

- Desktop, and landscape phones that keep the desktop layout: unchanged.
- The anagram, word ladder and other types with a text field. Name in the report any that has the same problem on a phone, but change nothing there.
- A new keyboard design. The pad is the shared one.

## Notes

- The slot fills after hydration. The wheel must not jump when it does: see `solveSlotReserve` in `src/config/solve-layout.ts` and how the crossword and book cipher deal with it (T191).
- T320: nothing may swap the board under a player who has started, and a saved copy goes on the board at hydration.
- Tablets use the same variant. The current `touch:lg` two-column layout may stay if everything is in view there with the pad open.
- Playwright shows no system keyboard. Assert on `inputmode`, focus and element positions, and say so in the report.
- Compare `scrollWidth` with the viewport width you set, never with `innerWidth`.
- The print layout (T273) must not change.

## Acceptance criteria

- [ ] **AC1**: On a phone the pad shows and types, and the system keyboard is not asked for.
  - _Verify (browser):_ `e2e/word-wheel.spec.ts` in a touch context at 390×664: tap the word, expect `inputmode="none"`; type with the pad and with tiles, delete, press Enter, expect the word under Found.
- [ ] **AC2**: The wheel, the word, the reply, the found count and the pad are all fully in view, with no scrolling of the page or the solver area.
  - _Verify (browser):_ the same spec measures every element's box at 390×664, 375×553 and 360×640 with a word half typed and again after a rejected word. Tiles are at least 44px and do not overlap. Screenshots in both themes.
- [ ] **AC3**: Found opens a sheet with the rating and every found word, and closing it returns to the wheel with the word being built unchanged.
  - _Verify (browser):_ the same spec.
- [ ] **AC4**: Letters not on the wheel cannot be typed from the pad, look unavailable, and are announced as unavailable. Other types' pads are unchanged.
  - _Verify (unit / browser):_ `puzzle-keyboard.test.tsx` covers the prop; `puzzle-keyboard` and `crossword-mobile` specs pass unchanged.
- [ ] **AC5**: With the device-keyboard setting on, the T323 behaviour is unchanged.
  - _Verify (browser):_ the T323 touch test, run with the setting on.
- [ ] **AC6**: Nothing moves when the pad appears after hydration.
  - _Verify (browser):_ a throttled load at 390×664 with layout shifts recorded: the wheel's box is the same before and after the pad mounts.
- [ ] **AC7**: Tablets in both orientations show everything in view with the pad, and desktop is unchanged.
  - _Verify (browser):_ screenshots at 820×1180 and 1180×820 with touch, and at 1280×800 without; the desktop word wheel tests pass unchanged.
- [ ] **AC8**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ the touch spec against the preview URL, or screenshots at 390px in both themes.
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
