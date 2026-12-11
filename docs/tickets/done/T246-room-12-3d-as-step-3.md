---
id: T246
title: "The 3D Room 12 takes the engraving's place as step 3 of the Snowed-In Case, if it is ready before 22 December"
milestone: M12
epic: E16
depends_on: [T245]
migrations: false
requires_human: true
preview: true
spec: ["SPEC §5.3", "docs/research/snowed-in-case.md"]
skills: []
---

# T246: The 3D Room 12 as step 3

## Context

The last part of the user's request of 2026-12-03 (see T236): if the 3D Room 12 (T245) is merged and the user has passed it on the preview before step 3 opens, it replaces the engraving as step 3 of the trail.

**This ticket has a deadline and is dropped if it misses it.** It must be merged before London midnight at the start of 22 December 2026 (`stepPublishedAt(3)`). Before then nobody has an attempt on step 3 in production, so the swap costs players nothing. After then the engraving stays as step 3, players' attempts on it are untouched, and the 3D puzzle stays on its own with its epilogue link: mark this ticket `dropped` in the README and do not build it.

**Human step:** the user says, on T245's preview, that the 3D room is good enough to be step 3. Do not start without that.

## Scope

**In**

- **Content.**
  - `content/scene-difference/room-12-3d.ts` gains `volume: "the-snowed-in-case"` and `volumePosition: 3`.
  - `content/spot-difference/room-12.ts` loses both. It keeps `publishedAt: stepPublishedAt(3)` and becomes an ordinary listed engraving puzzle.
  - The seed already parks a puzzle that holds a wanted volume position (`src/lib/data/puzzle-upsert.ts`); check it does so here, in both seed orders.
- **Everything keyed to the old step.** `grep -rn "room-12" src scripts content e2e` and settle each hit. At least:
  - `LEAD_INS` in `src/config/trail.ts`: the key moves to `room-12-3d`, so `isTrailStep("room-12")` becomes false and the engraving loses the trail's wording and chrome;
  - the step 3 fact's `source` in `content/accusation/the-accusation.ts` becomes `{ typeKey: "scene-difference", slug: "room-12-3d" }`;
  - the 3D solver's fixed copy under `trail` (the 2D solver words itself for the hotel; do the same);
  - `SCENE_KEY` in `src/components/trail/trail-teaser.tsx` stays: the teaser keeps the engraving's picture;
  - `scripts/dev/make-og.ts`, `src/lib/quick-play.ts` and the trail tests (`trail.test.ts`, `desk-trail.test.ts`, `trail-facts.test.ts`).
- **The trail's e2e specs** (`trail.spec.ts`, `accusation-trail-playthrough.spec.ts`, `desk-trail.spec.ts`): step 3 is now solved in the 3D type's static mode, which needs no WebGL and runs in CI.
- **The epilogue link** T245 added goes: the puzzle is now a step.
- SPEC §5.3 and the research note's "Step 3".

**Out**

- Any change to the room, its differences or its notes (T245).
- The engraving's picture or regions.

## Notes

- A trail step must be solvable by everyone, so the static mode is not a courtesy here. Solve step 3 with WebGL disabled before anything else.
- The Desk's case file (T239) ticks steps by volume position, and the trail's facts are joined through the accusation's source, so neither needs a change beyond the content. Confirm it on the preview rather than assume.
- Merge into `trail-preview` as well, with a `[preview]` commit (no force-push), so the released preview shows the new step 3.

## Acceptance criteria

- [ ] **AC1**: Step 3 of the trail is the 3D Room 12; the engraving is in no volume, is listed as an ordinary puzzle from 22 December, and shows no trail lead-in, fact or "Next clue".
  - _Verify (db + browser):_ `select type_key, slug, volume_position from puzzles` for both rows; `/snowed-in` and both solve pages with a past `TRAIL_AIR_DATE`.
- [ ] **AC2**: The seed makes the swap from the pre-swap database in one run, whichever file it reads first, and a second run changes nothing.
  - _Verify (cli):_ `pnpm db:seed` twice on a database seeded from `main`; the seed test for the parked position.
- [ ] **AC3**: Solving the 3D step 3 yields the step's fact in the case file, the accusation still verifies, and the whole trail plays through.
  - _Verify (cli + browser):_ `pnpm puzzles:verify`; `accusation-trail-playthrough.spec.ts` with step 3 solved in static mode.
- [ ] **AC4**: No reference to the old step is left: every `room-12` hit is either the engraving as an ordinary puzzle, the teaser's picture, or the new slug.
  - _Verify (code):_ The `grep` output, each hit accounted for in the report.
- [ ] **AC5**: It holds on the released preview, before the deadline.
  - _Verify (deploy):_ `trail-preview` with step 3 open: solve it live and with WebGL disabled; the Desk's case file ticks it.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
- [ ] **AC7**: While playing in live mode, a visible "Back to the whole room" button (design tokens, square, keyboard reachable) takes the camera from a framed difference back to the opening pose and orbit target: a flight, or a cut under reduced motion, through the camera limits. It shows on desktop and phone in both themes and covers neither a pane nor the notes. Added at the user's request, 2026-12-09.
  - _Verify (browser + unit):_ `@visual` spec in `scene-difference-live.spec.ts` (fly to the window, press it, the camera equals the opening pose; again by keyboard with reduced motion), stills at 1440 and 390 in Paper and Ink; `derive.test.ts` for the way back.
