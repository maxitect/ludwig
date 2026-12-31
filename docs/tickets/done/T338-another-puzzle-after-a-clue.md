---
id: T338
title: "After a trail clue, offer another puzzle: the solved footer leads on when there is no next clue to open"
milestone: M13
epic: E17
depends_on: [T204]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §4.7"]
skills: []
---

# T338: Another puzzle after a clue

## Context

Every solved footer offers "Another … puzzle", except on a step of the Snowed-In Case, which offers "The case file" and, if it is open, the next clue. People whose first solve of a visit is a trail clue go on to a second puzzle about half as often as others do (T285). The footer may be part of the reason. That is not proven: the clues also opened a day apart.

The user chose this from T285's plan (2026-12-31). **Low priority for the trail itself,** which has finished its run. The check on The Missing Moon below is the part with a date.

## Scope

**In**

- On a trail step whose next clue is not open, and on the last step, the footer also offers one link: "Another puzzle", to `/play`. "The case file" stays first. When the next clue is open, nothing changes: the clue is the better next step.
- **The Missing Moon** (opens 19 January 2027). Its puzzles are not in the trail's volume, so they should already get the usual "Another … puzzle" link. Confirm it. Then check what leads a player from one of its puzzles to the next, or back to the case. If nothing does, add a link back to the case file on the Desk. Do not reveal how many puzzles are left.
- SPEC §4.5 and §4.7, which say that a trail step shows no such link.

**Out**

- Any change to the footer of ordinary puzzles.
- The trail's landing page.

## Notes

- `caseFile` in `solve-chrome.tsx` is set for the trail's volume only.
- The footer must not grow taller on a phone, or shift after hydration (T276, T306).
- The Missing Moon's plot, answers and closing text are private until it opens. Test on a local build with the case's date in the past. Put no plot in the PR.

## Acceptance criteria

- [ ] **AC1**: On a trail step with no open next clue, and on the last step, the footer offers the case file and then another puzzle. With an open next clue, it is as before.
  - _Verify (unit):_ tests for the three cases.
  - _Verify (browser):_ screenshots of each in both themes at 1280px and 390px. The footer is no taller than an ordinary one at 390px.
- [ ] **AC2**: From each Missing Moon puzzle, a player can go on to another puzzle and back to the case.
  - _Verify (browser):_ walk the case on a local build with its date in the past.
- [ ] **AC3**: Nothing about The Missing Moon shows on production before its date.
  - _Verify (deploy):_ its puzzles answer 404 on the preview.
- [ ] **AC4**: SPEC §4.5 and §4.7 agree with the code.
  - _Verify (code):_ read the diff.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`, with the `solved-footer` and trail specs run.
