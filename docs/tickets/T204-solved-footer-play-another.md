---
id: T204
title: "Solved footer: \"Another crossword\", one press from a solve to the next puzzle of the kind"
milestone: M10
epic: E14
depends_on: [T202]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5", "docs/research/quick-play.md"]
skills: []
---

# T204: Solved footer: "Another crossword"

## Context

Today a solve ends at the stamp unless the puzzle has a "Next in volume". A player who wants one more goes back to a shelf and chooses again. This ticket closes the loop that T202 opens: after a solve, one button leads to the next unsolved puzzle of the same kind. Research §4 sets the limits: the player presses it, nothing advances on its own, and nothing nags.

## Scope

**In**

- **One button** in the solved footer of `src/components/puzzle/solve-chrome.tsx`, after "Next in volume" when that is present:
  - by default "Another {type name}" (for example "Another kakuro"), linking to `/play/<typeKey>`;
  - when the player arrived through `/play` in this sitting (the kind T202 stored in `sessionStorage`) and this puzzle's type belongs to that kind, the kind's own wording and route: "Another word game" to `/play/word`, and "Another puzzle" to `/play` for the "anything" pick. The wording for each kind lives with the kind in `src/config/quick-play.ts`.
- The button is shown on a fresh solve and when a solved puzzle is reopened. On a reopened puzzle it always uses the default wording, so the footer renders once and does not change after hydration.
- **Not shown** on a step of The Snowed-In Case (the `caseFile` footer keeps its two links).
- **SPEC §4.5 "On completion":** the button, its two wordings, and the three rules below.
- **Tests:** `solve-chrome.test.tsx` for the wordings and the trail exclusion; `e2e/solved-footer.spec.ts` for the loop.

**Out**

- Auto-advance, a countdown, or moving focus to the button. Focus goes to the footer as it does today.
- A session tally, goal or streak prompt (research §7).
- A third button ("Something else"). The footer holds at most "Next in volume" and this one.
- Any change to the pick itself (T202).

## Notes

- **The footer is the tightest layout on the site.** In the desktop panel it sits in a 24rem column at 1280×650 and 1440×800 with no document scroll (T170, T175), and a reopened footer must not move once shown (load CLS under 0.01, `e2e/epilogue-revisit.spec.ts`, T195). Two secondary buttons must wrap inside the panel without pushing anything off screen, on the compact-stamp types (`anagram`, `odd-one-out`) too.
- Reading `sessionStorage` happens at the moment of the solve, in the handler that already sets the solved state, not in a mount effect, so there is no second render that changes the label.
- This ticket touches a puzzle component, so the ticket gate runs `desktop-layout.spec.ts` in full (INSTRUCTIONS §2.1). It must be in the Gates line.
- `prefetch={false}` on the link, as on every `/play` link.

## Acceptance criteria

- [ ] **AC1**: After a solve reached through a kind, the footer offers another of that kind and it leads to a different unsolved puzzle.
  - _Verify (browser):_ signed out, visit `/play/word`, solve the puzzle it opens; the footer has a link "Another word game" with href `/play/word`; clicking it ends on a different puzzle whose type is one of the word kind's types. Repeat from `/play` and expect "Another puzzle" with href `/play`.
- [ ] **AC2**: After a solve reached from the library, the footer offers another of the type.
  - _Verify (browser):_ in a fresh context open a kakuro from `/puzzles/kakuro` and solve it; the footer has "Another kakuro" with href `/play/kakuro`.
- [ ] **AC3**: "Next in volume" is kept and comes first.
  - _Verify (browser):_ solve a puzzle that has a next in its volume; the footer shows "Next in volume" then the new button, in that order.
- [ ] **AC4**: A reopened solved puzzle shows the default wording and the footer does not move.
  - _Verify (browser + cli):_ reload the puzzle solved in AC1: the button reads "Another {type name}". `e2e/epilogue-revisit.spec.ts` passes.
- [ ] **AC5**: Nothing advances on its own.
  - _Verify (browser):_ after a solve, wait 10 seconds without input: the URL is unchanged and focus is on the solved footer, not on the button.
- [ ] **AC6**: A trail step's footer is unchanged.
  - _Verify (unit):_ `solve-chrome.test.tsx` renders a solved trail step and finds "The case file" and no link whose href starts `/play`.
- [ ] **AC7**: The footer fits the desktop panel and the phone solve mode with both buttons.
  - _Verify (browser):_ screenshots of a solved puzzle with a next in volume, in Paper and Ink, at 1280×650, 1440×800 and 390px, for a panel type (crossword), a board-only type (anagram) and a type with an epilogue in lines (rota): the document does not scroll at the two desktop sizes, and both buttons are fully inside the panel.
- [ ] **AC8**: SPEC §4.5 describes the button and its limits.
  - _Verify (code):_ `grep -n "Another" docs/SPEC.md` shows the text under "On completion".
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`, with `solved-footer.spec.ts`, `epilogue-revisit.spec.ts` and `desktop-layout.spec.ts` among the e2e specs run.
