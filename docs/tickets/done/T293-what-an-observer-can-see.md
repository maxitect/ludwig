---
id: T293
title: "Sightlines and the CCTV maze say what \"seen\" means, and show it: one stated rule for when a pillar blocks a cell, and the lines drawn on the board"
milestone: M4
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §2.3", "SPEC §4.5"]
skills: []
---

# T293: What an observer can see

## Context

Sightlines asks the player to mark every floor cell that no observer can see, and the CCTV maze to walk without entering a camera's view. Neither says when a cell counts as seen. Is a cell hidden when a pillar touches the line to it at all, when it covers the middle of the cell, or when it covers most of it? A player cannot work it out, and the play data says so: of the players who have started a sightlines puzzle, none has finished one.

The engine has one exact answer (`src/puzzles/_shared/visibility.ts`):

- A cell is seen when the straight line from the centre of the observer's cell to the centre of that cell crosses no pillar cell. Crossing any part of a pillar cell blocks it, however small the clip.
- A line that passes exactly through the corner where cells meet is blocked only when both cells on either side of that corner are pillars. One pillar touching the line at a corner does not block.
- The cell must also lie inside the observer's cone (its centre within the angle, edges included) and within its range, where it has one.

That is the rule to teach. It stays as it is: every published puzzle is proven unique under it.

## Scope

**In**

- **State the rule on the page** for both types, in words a player can apply: centre to centre, any touch of a pillar blocks, a bare corner does not. Say what the cone and range are where the puzzle has them, and replace or define "alcove".
- **Show it.** Words alone will not settle corner cases. Build the cheapest thing that lets a player test the rule on the board in front of them, and say which you chose and why:
  - a small fixed diagram beside the rules (three cases: clear, clipped by a pillar, grazing a corner); or
  - on the board, pressing or focusing a cell draws the line from each observer's centre to that cell's centre. In sightlines this gives nothing away the player could not rule by hand; say in the report whether it makes the puzzle trivial, and if it does, keep the diagram and not the live lines.
- Observers' cones are drawn so their edges can be read against the grid, in both themes. In the CCTV maze the cameras are hidden until revealed (a hint); the rule and the diagram still show before that.
- **A failed check teaches.** When Check names a wrong cell (T131), the board draws the line that proves it: the clear line to a cell wrongly marked hidden, or the blocking pillar on a cell wrongly left unmarked.
- Keyboard and screen-reader equivalents: the cell's readout says "seen by <observer>" or "hidden" only where that is not the answer itself; otherwise the rule text and the failed-check message carry it.
- The print rules line (`src/config/printable.ts`) says the same rule.
- SPEC §2.3 gets the rule in these words, so the page, the print-out and the spec agree.

**Out**

- Changing the engine's rule, or any puzzle's content or difficulty.
- The audit of other types' rules (T292).

## Notes

- If the report finds published puzzles whose answer turns on a corner graze that a reasonable player would call the other way, list them. Do not change them here; that is a content ticket for the user to decide.
- Lines are drawn in tokens only; a blocked line and a clear line must differ by more than colour.
- Both types are `panel` layouts on desktop and solve mode on phones; anything added must fit both without the document scrolling.

## Acceptance criteria

- [ ] **AC1**: Both solve pages state the rule, and the statement matches the engine.
  - _Verify (unit):_ A test builds the three cases of the rules text (clear, clipped, corner graze, plus both-sides-blocked corner) as grids and asserts `lineOfSight` returns what the text says.
  - _Verify (browser):_ `/puzzles/sightlines/reading-room` and a CCTV maze at 390px (touch) and 1280px, both themes: the rule and the demonstration are visible before the first move.
- [ ] **AC2**: A player can see the rule applied, by the method chosen.
  - _Verify (browser):_ Screenshots of the diagram, or of the lines drawn for a clear cell, a clipped cell and a corner-graze cell on a published puzzle. With the keyboard alone the same information is reachable.
- [ ] **AC3**: A failed check draws the proof for a named wrong cell.
  - _Verify (browser):_ Mark a seen cell as hidden, press Check, and expect the clear line to it; leave a hidden cell unmarked on a full attempt and expect the blocking pillar shown. Screenshots.
  - **Dropped for this PR** (orchestrator's call, 2026-12-22). Drawing the proof names a wrong cell, and repeated checks would then recover the whole answer. That contradicts the standing decision that check results must not be a solution oracle (T059, SPEC §4.1). A failed check restates the rule instead and names no cell. The user may reopen it.
- [ ] **AC4**: The report says whether live lines make sightlines trivial, and lists any published puzzle whose answer depends on a corner graze.
  - _Verify (cli):_ A script over `content/sightlines` and `content/cctv-maze` counts cells whose visibility flips if a corner touch were to block; the report lists the puzzles.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
