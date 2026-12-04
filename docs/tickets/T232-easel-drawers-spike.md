---
id: T232
title: "Spike: the drawers, hidden puzzles, case files and props on the easel"
milestone: M12
epic: E16
depends_on: [T231]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T232: Spike: what the easel has in place of the desk's drawers

## Context

User question (2026-12-03): with the easel now showing on every portrait screen (T231), including tablets, how do the desk's drawers and bonuses carry over? Today the easel has none of them (T218: "No drawers, props or hidden puzzles"), so a player on a phone or portrait tablet cannot reach the hidden puzzles, case files or locked drawers, and cannot find the note under the calendar pad. This spike settles a design before anything is built.

What the desk has that the easel lacks:

- the two locked top drawers and their keys, the hidden puzzles and case files in the drawers (T219, T229);
- the calendar pad with the streak, and the note under it;
- the Casebook (a link to `/casebook`), the out-tray of solved sheets, the pencil, pawn and bishop.

## Scope

**In**

- **At least three directions**, each sketched as stills at 390x844 and 768x1024 in both themes, with a short case for and against. For example:
  - a plan chest or flat-file cabinet beside or under the easel, its shallow drawers standing in for the desk's (locked ones with the same escutcheon and key);
  - a portfolio case leaning on the easel's leg, opened to show what is filed in it;
  - the easel's ledge as the desk top: the calendar pad, pencil and Casebook on it, the note under the pad;
  - drawers as further boards: flipping the board over or lifting a sheet of tracing paper to show what is pinned behind.
- **One direction prototyped** in the kitchen sink (`src/app/dev/kitchen-sink/three-spike/`): finding the note, opening a locked and an unlocked place, taking a hidden card and opening a case file, by touch and keyboard, at 390x844. The kitchen sink has no session, so feed the prototype a fixed value of the shape `getDeskDrawers` returns (`src/lib/data/desk-drawers.ts`), with one locked place, one unlocked, one hidden puzzle and one case file; do not call the data layer from it.
- **The rules stay one:** locks, hidden puzzles and case files come from the same `getDeskDrawers` derivation and `content/desk.ts`, so a drawer opened on the desk is open on the easel and the reverse. Say how the desk's place names (`left-top` to `right-bottom`, `under-pad`) map to the easel, without new content.
- **Fit:** the chosen direction keeps T231's rule that the whole scene and its buttons fit one screen under the header. Say what moves to make room.
- **Accessibility:** the "In the drawers" list (T219) becomes visible on the easel, or the easel gets an equivalent; say which.
- **Budget:** triangles, textures and chunk size added to the board's chunk.
- **Write-up:** a "The easel's drawers (T232)" section in `docs/research/three-js-set-pieces.md` with a recommendation, then file the build ticket as **T247** (reserved) for the recommended direction, with acceptance criteria and `requires_human: true`, and add it to the README. Its human step is the user confirming or changing the direction on this spike's preview; it is not built before that.

**Out**

- Building it.
- New hidden puzzles or case files.

## Notes

- **Three.js spike: Opus implementer, brutal art-director review** of the stills and the prototype. A direction that reads as a game menu bolted onto the easel, rather than a thing in Ludwig's room, is NOT CLEAR.
- Visual sign-off is the agent's own, then the user picks a direction on the preview. No human-approval criterion.

## Acceptance criteria

- [ ] **AC1**: Three or more directions, each with stills at both sizes in both themes, are in the research note.
  - _Verify (code):_ The section and image paths exist.
- [ ] **AC2**: The prototype opens the note, a locked place, an unlocked place, a hidden card and a case file by touch and by keyboard at 390x844.
  - _Verify (browser):_ A Playwright run against the kitchen sink with screenshots.
- [ ] **AC3**: The write-up recommends one direction, maps every desk place, and states the budget and what moves to keep the fit.
  - _Verify (code):_ Read the section.
- [ ] **AC4**: The build ticket T247 is filed for the recommended direction, marked for the user's confirmation, and listed in the README.
  - _Verify (code):_ The file and the README row exist.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
