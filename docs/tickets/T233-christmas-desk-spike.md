---
id: T233
title: "Spike: the Snowed-In Case on the Desk, and a Christmas dressing for the desk and easel in season"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T233: Spike: Christmas on the Desk

## Context

User question (2026-12-03): how do the Christmas puzzles fit into the Desk, and can the Desk take on a Christmas look during the Christmas period?

The Christmas puzzles are the Snowed-In Case trail (M9, SPEC §5.3): seven steps on `/snowed-in`, the teaser public from 5 December, step 1 out on 20 December and the special airing on 26 December (`src/config/trail.ts`). Today the Desk shows the trail only as a card below the hero; the 3D desk and the easel know nothing of it.

**Timing.** Step 1 is out on 20 December. The spike has to report quickly, and the build tickets it files must be small enough to merge by about 15 December, so the dressing is up before the trail opens. If a direction cannot be built in time, say so and recommend the part that can.

## Scope

**In**

- **The trail on the Desk.** Directions for how the trail lives in the scene on the desk and on the easel. For example:
  - a case file of its own on the desk top (a folder tied with string, "The Snowed-In Case"), opening to the step list and the trail's case file (T185), its pages filling as steps are solved;
  - the released steps as a pile of their own, beside Continue and Today, until the trail is finished;
  - before 20 December, a sealed envelope or a hotel telegram counting down to step 1, linking to the teaser.
  Cover the states: teaser only, steps out and unsolved, part solved, accused and closed. Say how it works on the easel (T231) and where the scene does not show (the shelves).
- **A Christmas dressing,** on in a window set in config (propose one, for example 1 December to 6 January, London time), off otherwise, and testable with a date override on previews. In the house style: ink, paper and the one red, plus the walnut. For example: snow at a window in the room's wall, a sprig of holly on the nameplate, a small tree or a wreath, a wrapped parcel among the props, a paper chain. Nothing that hides a pile, a drawer or a button, and nothing that moves while the scene is idle (frames are drawn only while something moves). Both themes.
- **Budget:** extra triangles, textures and chunk size, and whether the dressing is a separate chunk fetched only in season.
- **Fallbacks:** what the shelves and the reduced-motion page show of the trail and the season, if anything.
- **Stills** of the recommended direction at 1440x900 and 390x844 in both themes, in and out of season, and a prototype of the trail's place in the kitchen sink.
- **Write-up:** a "Christmas on the Desk (T233)" section in `docs/research/three-js-set-pieces.md`, then the build tickets (next free ids: the trail's place, and the dressing, as separate tickets so the dressing can ship alone), each with acceptance criteria, in the README.

**Out**

- Building it.
- Changing the trail's puzzles, dates or rules (M9).
- Christmas puzzles beyond the trail (say if the user should be asked about any).

## Notes

- **Three.js spike: Opus implementer, brutal art-director review.** Clip-art Christmas (cartoon snowmen, glitter, gradients, off-token greens) is NOT CLEAR; the dressing should look like Ludwig's room in December, not a festive template.
- Nothing about the trail that the trail itself keeps server-side (the closing text, eliminations: SPEC §5.3) may reach the Desk's payload.
- Visual sign-off is the agent's own; the user chooses on the preview.

## Acceptance criteria

- [ ] **AC1**: The write-up covers the trail's place in every state, on the desk, the easel and the shelves, and the dressing, with a recommendation and a date plan that lands before 20 December.
  - _Verify (code):_ Read the section.
- [ ] **AC2**: Stills of the recommendation are attached for both sizes, both themes, in and out of season.
  - _Verify (code):_ The image paths exist and are linked from the write-up.
- [ ] **AC3**: The prototype shows the trail's place in the kitchen sink and opens `/snowed-in` from it.
  - _Verify (browser):_ A Playwright run with screenshots.
- [ ] **AC4**: The build tickets are filed, separately for the trail and the dressing, and listed in the README.
  - _Verify (code):_ The files and README rows exist.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
