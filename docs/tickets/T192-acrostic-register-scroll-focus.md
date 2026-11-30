---
id: T192
title: "Acrostic: make the scrolling letter reachable by keyboard"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §6", "SPEC §8.3"]
skills: []
---

# T192: Acrostic: make the scrolling letter reachable by keyboard

## Context

T181's review found an axe `scrollable-region-focusable` violation on `/puzzles/acrostic/the-guest-register` at desktop widths. The 24-line guest register (T180) overflows the board cell, which scrolls (`panel:overflow-y-auto` on the `BoardCell` in `src/puzzles/acrostic/solver.tsx`) and holds nothing focusable, so a keyboard user cannot scroll it. This is step 1 of the Christmas trail, which the producers see on the private preview (T181).

## Scope

**In**

- Make the scrolling region keyboard-reachable (for example `tabIndex={0}` with an accessible name on the scrolling element, following how other panel scrollers handle it), with a visible focus ring from the design tokens.
- Cover it in `e2e/a11y.spec.ts` so the `[slug]` row for a long acrostic has no violation.

**Out**

- Any change to the acrostic content or the trail lead-in.

## Acceptance criteria

- [ ] **AC1**: axe reports no `scrollable-region-focusable` violation on `/puzzles/acrostic/the-guest-register` at 1280px and 390px.
  - _Verify (e2e):_ the a11y spec row passes (released locally with `TRAIL_AIR_DATE` set to a past date).
- [ ] **AC2**: Tab reaches the letter, and the arrow keys scroll it; the focus ring is visible in both themes.
  - _Verify (browser):_ screenshots in both themes at 1280px.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
