---
id: T317
title: "The jammed drawer in 3D: crooked on the desk and the plan chest, catching on each pull"
milestone: M12
epic: E16
depends_on: [T315]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T317: The jammed drawer in 3D: crooked on the desk and the plan chest, catching on each pull

## Context

The design is [new-year-case.md](../../research/new-year-case.md). See "The three views".

## Scope

**In**

- Desk: `desk-model.tsx` and `desk-canvas.tsx`. Plan chest: `plan-chest.tsx` and `chest.tsx`, drawer 6.
- Crooked and proud, a paper corner, three catching pulls, the label taken into the hand like the note under the pad, then true and open with the case folder inside.
- Re-cut the loading stills only if the crooked drawer visibly pops in.

**Out**

- The plain view (T316). Sound (the site has none).

## Notes

- **Implementer model: Opus.** **Art review: yes** (`docs/tickets/ART-REVIEW.md`), a brutal one: crude rendering is NOT CLEAR.
- **Perf review: yes** (`docs/tickets/PERF-REVIEW.md`): the demand frame loop stays idle at rest (T291).
- Interaction specs are `@visual`.
- The repository is public. Nothing from `.private/new-year-case-ending.md` except what this ticket is told to publish goes into a file, commit, pull request or report.

## Acceptance criteria

- [ ] **AC1**: The jam reads as a jam at rest, on the desk and at the easel.
  - _Verify (browser):_ Stills, both themes, 1280px and 390px; art review CLEAR.
- [ ] **AC2**: Three pulls free the label and solving it opens the drawer, by pointer, touch and keyboard.
  - _Verify (browser):_ `@visual` specs for desk and chest, run through the gate.
- [ ] **AC3**: With reduced motion nothing slides, and the frame cost is as before.
  - _Verify (browser):_ Spec, and `three-perf` figures before and after.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
