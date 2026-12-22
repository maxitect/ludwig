---
id: T312
title: "The trail's button plays the next clue: \"Play the third clue\" goes straight to the puzzle, and nothing on `/snowed-in` repeats \"Go to the steps\""
milestone: M9
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.3"]
skills: []
---

# T312: The trail's button plays the next clue

## Context

On `/snowed-in` the landing's button can read "See your case file", which jumps to the steps (`#steps-heading`). On a phone the file already has a "Go to the steps" link that does the same thing (T242), so the page shows two controls for one action. The user (2026-12-22) wants the button to name the clue the player is on and take them straight to it: "Play the first clue", "Play the second clue", and so on.

`trailAction` in `src/components/trail/trail-step-states.ts` words the button (T304, SPEC §5.3 "The landing's action"). Today it returns:

| State | Label | Goes to |
|---|---|---|
| Step 1 not yet open | See when it starts | `#notice-heading` |
| New visitor, an open step | Start with clue 1 | the step's solve page |
| Started, an open step | Continue: clue n | the step's solve page |
| Every released step solved, more to come | See your case file | `#steps-heading` |
| Step 7 solved | Read your closed case | `#case-file-end` |

## Scope

**In**

- **One wording for the play action.** With an open step, the button reads "Play the first clue" to "Play the seventh clue" (the ordinal of the open step's position) and links to that step's solve page. This replaces both "Start with clue 1" and "Continue: clue n".
- **No "See your case file".** When every released step is solved and the next is not out yet, there is no clue to play. In place of the button, show when the next clue opens, from the next slot's `opens` (for example "The fourth clue opens on 23 December"), as plain text in the button's place and at its height, so nothing on the page moves (T304's first-screen layout at 360×640 and from 1024px holds).
- "See when it starts" and "Read your closed case" stay as they are.
- The note under the button for a new visitor ("The first clue takes a few minutes. No account needed.") and the `first` flag stay.
- Update `trail-step-states.test.ts`, `e2e/trail-landing.spec.ts` and any other spec that reads the old labels, and SPEC §5.3 ("The landing's action").

**Out**

- The "Go to the steps" link on phones, the envelopes and the rest of the case file.
- The Desk's case file (T239) and the trail's emails.

## Notes

- **Wording: "clue", not "puzzle".** The page already says "A seven-clue Christmas mystery to solve, one clue a day" and "The first clue takes a few minutes", so "Play the third clue" matches. This is the orchestrator's choice between the two the user named; the user may change it.
- **The caught-up state is a guess at what the user wants.** The request covers the case with a clue to play. If the user would rather the caught-up button replay the latest clue, or do something else, that changes only the fourth row of the table.
- The server's HTML holds the new visitor's button and the account's or `localStorage` progress rewords it after the swap (T304). The new labels differ in length ("Play the seventh clue" is the longest): check the button does not wrap or shift at 360px.
- The trail specs run in CI only on the `trail` target, and locally need a build with `TRAIL_AIR_DATE` in the past.
- The trail is live and the special airs on 26 December, so this is worth doing soon.

## Acceptance criteria

- [ ] **AC1**: `trailAction` returns "Play the nth clue" with the open step's solve page for every position from 1 to 7, for a new visitor and for a player with progress, and never returns "See your case file", "Start with clue 1" or "Continue: clue n".
  - _Verify (unit):_ `pnpm test --project unit src/components/trail/trail-step-states.test.ts` passes, with a case per position and for both kinds of player. `grep -rn "See your case file\|Start with clue\|Continue: clue" src e2e` finds nothing.
- [ ] **AC2**: With steps 1 and 2 solved and step 3 open, the button on `/snowed-in` reads "Play the third clue" and pressing it opens step 3's solve page, signed in and signed out.
  - _Verify (browser):_ a headless Playwright run against a build with `TRAIL_AIR_DATE` in the past: solve two steps (signed out, then with an account), load `/snowed-in`, read the button and follow it. Screenshots in both themes at 1280px and 390px.
- [ ] **AC3**: With every released step solved and the next not yet released, the page shows when the next clue opens in the button's place, with no link to `#steps-heading` there, and the folder and the line above keep their positions.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set so that three steps are out, solve all three, load `/snowed-in` at 360×640, 390×844 and 1280×800, and compare the bounding boxes of the line, the folder and the cookie notice with the state in AC2. Screenshots in both themes.
- [ ] **AC4**: "See when it starts" before step 1 opens and "Read your closed case" after step 7 are unchanged.
  - _Verify (unit):_ the existing cases in `trail-step-states.test.ts` pass unedited.
- [ ] **AC5**: The button does not wrap or move the layout for its longest label at 360px.
  - _Verify (browser):_ with step 7 open, at 360×640 the button is one line and the first screen still holds the line, the button and the folder's top, as T304's spec checks.
- [ ] **AC6**: SPEC §5.3 describes the new labels and the caught-up line.
  - _Verify (code):_ `grep -n "Play the" docs/SPEC.md` finds it and `grep -n "See your case file" docs/SPEC.md` finds nothing.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass, with the trail specs run.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0, and `e2e/trail-landing.spec.ts` and `e2e/trail.spec.ts` pass against a build with the trail released.
