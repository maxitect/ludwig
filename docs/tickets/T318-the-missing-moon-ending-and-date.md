---
id: T318
title: "The Missing Moon: publish the closing paragraphs and set the date (the user runs this the evening before)"
milestone: M12
epic: E16
depends_on: [T316, T317]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §6.3"]
skills: []
---

# T318: The Missing Moon: publish the closing paragraphs and set the date (the user runs this the evening before)

## Context

The last step, **left for the user**: the orchestrator does not start it. The design is [new-year-case.md](../research/new-year-case.md). Proposed: merge on Monday 18 January 2027 for a release at midnight into Tuesday 19 January. If it is not run, the case stays hidden.

## Scope

**In**

- Replace the stand-in in `content/desk.ts` with the closing paragraphs from `.private/new-year-case-ending.md`.
- Set the date in `src/config/second-case.ts`.
- One commit, merged straight away.
- **Before the release, check the way in on a phone** (from T285, user, 2026-12-31). At 390px, signed in and signed out, and once inside an app's own browser (open a link from a message): the first screen a player meets offers one clear thing to press, and it leads to the first puzzle. The trail's landing lost many phone visitors before it had such a button (T304, T312). A fault found here goes in its own ticket, before the date is set.

**Out**

- Anything else. No new puzzle, copy or drawing change.

## Notes

- Pushing the branch publishes the ending, a few hours before the case opens. Do not push earlier.

## Acceptance criteria

- [ ] **AC1**: The committed date is the release date and the stand-in is gone.
  - _Verify (cli):_ `pnpm puzzles:verify && pnpm test` pass.
- [ ] **AC2**: After midnight the drawer is jammed on production and nothing showed before it.
  - _Verify (deploy):_ Desk and sitemap checked the evening before and after London midnight.
- [ ] **AC3**: Solving all four shows the closing paragraphs.
  - _Verify (browser):_ Walk the case on a local build seeded with the date in the past.
- [ ] **AC4**: On a phone, the way from the first screen to the first puzzle is one clear press at a time.
  - _Verify (browser):_ on a local build with the date in the past, at 390px, signed in and signed out. On the release day, the user opens a link to it from a message on a real phone.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
