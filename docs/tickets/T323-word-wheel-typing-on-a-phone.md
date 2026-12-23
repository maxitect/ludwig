---
id: T323
title: "Word wheel: a player on a phone can enter a word, by the tiles and by the phone's keyboard (user report)"
milestone: M6
epic: E11
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.7"]
skills: []
---

# T323: Word wheel typing on a phone

## Context

User report (2026-12-23): on a phone, nothing can be typed into the word wheel, because the keyboard never opens.

The "Your word" field in `src/puzzles/word-wheel/solver.tsx` has had `inputMode="none"` since T090, so a tap on it brings up no keyboard on any touch device. The wheel's tiles are meant to be the input there. Unlike `CellGrid` and the cipher key panel, the field does not read the device-keyboard setting (`usePuzzleKeyboard`, `keyboard-store.ts`), so a player who asked for the phone's keyboard does not get it either.

Not yet known: whether the tiles also failed for the user, or whether the field looked like the only way in and the tiles were not tried.

## Scope

**In**

- Reproduce on a phone size first, and say in the report which of the two it was: the tiles do nothing, or the tiles work and only the field is dead.
- A tap on a tile adds its letter, on a phone and a tablet. If that is broken, fix it.
- A tap on the field opens the phone's keyboard, and typed letters go into the word. Enter on that keyboard submits.
- A tap on a tile does not open the keyboard. Today `type()` focuses the field after every tile, which would raise the keyboard over the wheel once the field accepts it.
- The wheel and the word stay in view while the keyboard is open, or the page scrolls so that the word is.
- SPEC §6.7 "Touch input" gains a line on the word wheel.

**Out**

- Fillomino and Troix, which also set `inputMode="none"`: they have their own pads. Check that each can be played on a phone and name what is wrong in the report, but fix nothing there.
- Adding the shared on-screen pad (`PuzzleKeyboard`) to the wheel. The tiles are the pad.

## Notes

- Playwright's touch emulation shows no system keyboard. Assert on the field's `inputmode` attribute and on focus, and say in the report that the real keyboard was not seen unless it was checked on a device.
- The solve page hides the footer and fixes the layout under `touch`; check that the field is not behind anything at 390px wide.

## Acceptance criteria

- [ ] **AC1**: The report says what failed for a phone player, with a recording or screenshots from a phone-sized touch context.
  - _Verify (browser):_ `/puzzles/word-wheel/night-wheel` at 390×844 with touch on, before the fix.
- [ ] **AC2**: Tapping tiles builds a word and Enter submits it, without the field taking focus.
  - _Verify (browser):_ a spec in `e2e/word-wheel.spec.ts` in a touch context: tap tiles, expect the word, expect `document.activeElement` not to be the field, submit, expect the word under Found.
- [ ] **AC3**: Tapping the field focuses it with an `inputmode` that shows a keyboard, typed letters reach the word, and Enter submits.
  - _Verify (browser):_ the same spec file, touch context: tap the field, expect `inputmode` to be absent or `text`, type, submit.
- [ ] **AC4**: Desktop is unchanged: typing with a hardware keyboard and clicking tiles both work, and focus returns to the field after a tile click.
  - _Verify (browser):_ the existing word wheel specs pass unchanged.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ the touch spec against the preview URL, or screenshots at 390px in both themes.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
