---
id: T244
title: "Case file fixes: the cord unties like a real bow, a held card's pin is not cut off, and a step's back link returns to the case file"
milestone: M9
epic: E13
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3"]
skills: ["/fix"]
---

# T244: Case file fixes (untie, pin, back link)

## Context

User note (2026-12-04, on the released `trail-preview`): "the animation for how the bow opens is not good enough", and "the bow just disappears and then the ribbon slides off whereas it should open and the ribbon open too".

Today (T242, `src/components/trail/case-file.css`, "Untying"): the whole bow scales down to a squashed dot (`scale: 0.12 0.3` over 200 ms), then the cord group (`.cf-ties`) slides off to the right as one rigid piece (380 ms). Nothing reads as a bow being untied: the loops don't move, the knot doesn't loosen, the cord never goes slack.

A second user note the same day: pressing a suspect's index card opens it large in a dialog, and its drawing pin is cut off at the top instead of standing out over the dialog's edge. Likely cause: the held dialog in `src/components/trail/pick-up.tsx` has `overflow-y-auto`, which clips the `Pin` drawn at `-top-4` (`trail-teaser.tsx`).

A third user note the same day: opening a step from `/snowed-in` and pressing the solve page's back link goes to the puzzle type's page, not back to the case file. Cause: `SolveChrome` passes `caseFile ? null : launchOrigin` to `backTarget` (`src/components/puzzle/solve-chrome.tsx`), so a trail step always falls back to its type page, and `/snowed-in` is not a launch page in `src/utils/launch-origin.ts` (`hubLabels`).

## Scope

**In**

- **A trail step's back link returns to the case file.** On a trail step (`caseFile` set) the back link reads "Back to the case file" and goes to `/snowed-in`, however the step was reached: from the landing, another step's "Next clue", the Desk's file (T239) or a direct load. This applies to both the full link and the touch icon link with its `aria-label`, with `prefetch={false}` (T241). It lands on the open file, not the closed cover: the file is open only when `sessionStorage` holds `CASE_OPEN_KEY` (`src/utils/case-file-open.ts`, read by a script in the head before first paint), and a step reached by a direct load or from the Desk has never set it. So a trail step's solve page calls `markCaseOpen()` (on mount or on the link's press), and the file is then open with no untie when the player arrives. Non-trail solve pages keep T223's back targets. A unit test on the back target and an e2e step that presses back from a step, both failing without the fix.

- **The held card's pin shows whole.** On a picked-up index card (and anything else held in `pick-up.tsx` that carries a pin or clip, such as Exhibit A's paper clip), the pin sits over the card's top edge and outside the dialog, uncut, at every size. A tall card on a short screen still scrolls, without clipping the pin.

- An untie a player recognises at a glance, as a sequence:
  1. One tail is pulled (the press is the pull).
  2. Its loop shrinks and slips through the knot, then the other loop follows.
  3. The knot loosens, and the crossing cords go slack. They lift off the board and curve rather than stay straight.
  4. The ribbon opens too: the crossing cords unwrap from the board, each strand peeling back from the knot and falling open to the sides, not sliding off as one rigid piece. The holly and tag go with the ribbon or drop aside.
  5. Then the cover swings open, as it does now.
- The cord and loops change shape (SVG path morphs or animated strokes with `motion`), not scale as rigid groups. Keep the cord's weight, colour and ink edge from `cover.tsx`.
- The timing feels physical, at about 0.8 to 1.4 s from press to open file. A second press during the untie doesn't restart or break it.
- Today the press calls `markCaseOpen()` at once, which sets `data-case-open` and so the open state's CSS. If the untie is driven by `motion` rather than CSS alone, keep that one attribute as the source of truth for "open": the untie plays first and sets it when it ends, and keyboard focus landing in the contents (which opens the file today) still opens it at once, with no untie.
- Reduced motion, no JavaScript, and a return in the same sitting are unchanged (the file is already open).
- No layout shift and no extra work after the file is open. The steps stay reachable by keyboard and screen reader throughout.
- The cover parts T239 reuses (`Cord`, `Bow`, `CoverTies`) keep their static drawing and exports.

**Out**

- The file's layout, contents or the Desk's 3D file (T239).
- Back links on non-trail solve pages.

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`). Opus implementer. The reviewer judges the motion frame by frame and in real time, as a motion designer would. A shrink, a fade or a rigid slide standing in for untying is NOT CLEAR.
- Record the untie as a frame strip (at least 12 frames) and a short video (Playwright `recordVideo`) at 1440x900 and 390x844, in Paper and Ink. Attach both to the report.
- `motion` is already a dependency. Look at how T242 drives `.cf-open` before changing the trigger.

## Acceptance criteria

- [ ] **AC1**: The untie shows the five beats in Scope, in order. The bow never just vanishes and the cord never leaves as one rigid piece.
  - _Verify (browser):_ A frame strip and a video at 1440x900 and 390x844, Paper and Ink, attached to the report.
- [ ] **AC1b**: A held index card's pin, and Exhibit A's clip, show whole over the card's edge.
  - _Verify (browser):_ Screenshots of each held item at 1440x900 and 390x844, and at 390x600 for a card that scrolls, in Paper and Ink.
- [ ] **AC1c**: From each way of reaching a trail step, the back link reads "Back to the case file" and lands on `/snowed-in` with the file open; non-trail back targets are unchanged.
  - _Verify (browser + unit):_ A spec against a local build with `TRAIL_AIR_DATE` released (desktop and mobile), and `launch-origin.test.ts` / `solve-chrome.test.tsx` with a new trail case. The direct-load case runs in a fresh browser context (empty `sessionStorage`) and asserts `data-case-open` on `/snowed-in` after pressing back.
- [ ] **AC2**: Reduced motion, no JavaScript and a same-sitting return show the file open with no animation. A double press mid-untie ends in the open file.
  - _Verify (browser):_ A spec for each case.
- [ ] **AC3**: Load CLS stays under 0.01, there are no hydration or console errors, and `/snowed-in` still prerenders.
  - _Verify (cli + browser):_ The build route table and a `PerformanceObserver` probe.
- [ ] **AC4**: The art review is recorded as CLEAR.
  - _Verify (code):_ The verdict, the frames and the video in the report.
- [ ] **AC5**: It holds on a released preview.
  - _Verify (deploy):_ Merge into `trail-preview` with a `[preview]` commit (no force-push), then record the untie there.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
