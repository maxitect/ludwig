---
id: T316
title: "The jammed drawer in the plain view and the link lists"
milestone: M12
epic: E16
depends_on: [T315]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6.3"]
skills: []
---

# T316: The jammed drawer in the plain view and the link lists

## Context

The design is [new-year-case.md](../../research/new-year-case.md). See "The three views" and the jammed-against-locked table.

## Scope

**In**

- `drawer-chest.tsx`: the front askew, the paper corner, no keyhole, "Stuck", the catching movement over three presses, the label lying below, then the drawer true and open once solved.
- `drawer-list.tsx`: "stuck", each pull announced, the label's link after the third.
- Extend `desk-drawers.spec.ts` for the jam (in the released e2e run).

**Out**

- The three.js scenes (T317).

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`), as T283 had.
- Design tokens only; the chest keeps its raw-token allowlist. Reduced motion: words and paper change, nothing slides.
- The repository is public. Nothing from `.private/new-year-case-ending.md` except what this ticket is told to publish goes into a file, commit, pull request or report.

## Acceptance criteria

- [ ] **AC1**: Three presses free the label and solving it opens the drawer, by pointer, touch and keyboard.
  - _Verify (browser):_ The spec, desktop and mobile.
- [ ] **AC2**: Jammed and locked are told apart at a glance.
  - _Verify (browser):_ Stills of each pull, locked beside jammed, both themes at 1280px and 390px; art review CLEAR.
- [ ] **AC3**: A screen reader hears each pull.
  - _Verify (browser):_ The status line's text after each press.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
