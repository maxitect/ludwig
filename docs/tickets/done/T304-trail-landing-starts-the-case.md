---
id: T304
title: "The trail's landing starts the case: on a phone the first screen says what this is and offers the first clue, and the cookie notice covers neither (**urgent: merge by 24 December**)"
milestone: M9
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.3", "SPEC §7.7"]
skills: []
---

# T304: The trail's landing starts the case

## Context

The trail brought the most visitors the site has had, most of them on phones from a link, and most of them leave `/snowed-in` without starting a clue. Those who do start nearly all finish. So the loss is at the landing.

What a phone visitor sees first (checked on production at 390 by 700, as a link opened inside a social app): a closed grey folder tied with red cord, titled "The Snowed-In Case". No sentence says what it is, that it is a puzzle, or that there is anything to press. The cookie notice covers the bottom third of the screen, and "Go to the steps" is under it. The only link to a puzzle is some 2,400px down the page, reached after untying the cord (T242, T244). The folder is a good toy for someone who already means to play; it is a wall for someone deciding in five seconds.

The special airs on 26 December. The days around it are the most traffic the trail will get, so this ships before then or not at all.

## Scope

**In**

- **The first screen on a phone, before any scroll or tap, holds three things:** one line that says what this is ("A seven-clue Christmas mystery to solve, one clue a day"), the main action ("Start with clue 1", or "Continue: clue n" for a visitor with progress, or the day's newest open clue), and how long a clue takes if we can say it honestly.
  - The action goes straight to the step's solve page. No untying needed.
  - The folder stays, below or behind the action, for those who want to open it. Its cord, pick-up and contents are unchanged.
- **The cookie notice does not cover the action** on `/snowed-in` at 360×640, 390×700 and 390×844. Either the action sits above the notice's height, or the notice is shorter on a phone. Its wording and the choice it offers stay as they are (SPEC §7.7): no pre-ticked consent, no dismissing by scroll.
- With JavaScript slow or off, the line and the action are in the first HTML, not waiting on the folder's script.
- Signed in or out, with or without progress, before step 1 opens and after the case is closed: the action reads rightly in each state (`trail-card-state.ts` has the states).
- Desktop gets the same line and action near the top; the folder's presentation there is otherwise unchanged.
- **Measure it.** The report says how the effect will be read afterwards from data already kept: starts of step 1 against views of `/snowed-in`, per day, before and after the release, phones apart. No new tracking.

**Out**

- Redesigning the case file, its art or its contents.
- The cookie notice anywhere else, or its wording.
- The Facebook in-app browser: an emulated check found the page loads and runs there with no errors, so its visitors leave for the reason above. A real-device check is the user's if they want one.

## Notes

- Small and fast is the point: one line, one button, the notice's overlap. Anything larger goes in the report as a follow-up.
- No art review gate; the reviewer checks the first screen at the three phone sizes in both themes and that it looks deliberate.
- `e2e/` trail specs assert the folder's behaviour; the trail runner in CI must pass with the trail released.

## Acceptance criteria

- [ ] **AC1**: At 360×640, 390×700 and 390×844 with touch, on first load with the cookie notice showing, the explaining line and the main action are fully visible and not under the notice.
  - _Verify (browser):_ A spec asserts the action's box lies inside the viewport and does not intersect the notice's box at the three sizes; screenshots in both themes, plus 1280px.
- [ ] **AC2**: One tap on the action opens the right step: clue 1 for a new visitor, the next unsolved open clue for one with progress, the case file's end once solved.
  - _Verify (browser):_ Signed out with no progress, signed out with local progress on step 1, signed in with two steps solved, and with all seven solved.
  - _Verify (unit):_ The state function's cases, including before release and after the case is closed.
- [ ] **AC3**: The line and the action are in the server's HTML.
  - _Verify (api):_ `curl` the local page; the link to the step and the line are in the response body.
- [ ] **AC4**: The folder still unties, opens and holds what it held.
  - _Verify (browser):_ The existing case-file specs pass unchanged.
- [ ] **AC5**: The report gives the query that will measure the change, and the days to compare.
  - _Verify (cli):_ The SQL is in the report, with no figures.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes, with the trail specs it selects.
