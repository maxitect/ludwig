---
id: T191
title: "Stop the book cipher's page controls shifting when the on-screen pad mounts after hydration"
milestone: M5
epic: E1
depends_on: [T173]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5"]
skills: []
---

# T191: Stop the book cipher's page controls shifting when the on-screen pad mounts after hydration

## Context

After the fixes in T173, Lighthouse (mobile, 390×844, five runs per page, production build) gives CLS 0 on 33 of the 34 solve pages in every run. The exception is `/puzzles/book-cipher/bowerbird-nest`: CLS 0.0145 in all five runs, from one shift of `nav[aria-label="Pages"]` (the Previous/Next page controls) in `src/puzzles/book-cipher/solver.tsx`.

Cause, traced in T173's review with a Playwright probe (390×844, touch, 6× CPU throttle) that sampled the layout each frame:

```
416 ms  reader=false pad=false  section height 774  nav y 774
560 ms  reader=false pad=true   section height 510  nav y 510
layout-shift 0.0145  NAV.Pages  previous y 0 → current y 510
```

`PuzzleKeyboard` (`src/puzzles/_shared/puzzle-keyboard/puzzle-keyboard.tsx`) returns `null` until `usePadWanted()` is true, and that hook's server snapshot is `false`. So the server render and the first client render have no pad, the book's section takes the whole solver height, and when the pad mounts after hydration the section shrinks by the pad's height and the page controls move up. The `reader` layout (`touch && !padWanted`) is not involved: it stays off throughout. Other solvers mount the same pad late; only the book cipher has a visible element whose position depends on it.

## Scope

**In**

- Make the book cipher's touch layout the same before and after hydration: keep the pad's space from first paint (for example by rendering the pad on the server and hiding it with CSS outside the `touch:` variant, or by reserving its height), without changing the reader and pad behaviour that `e2e/book-cipher-mobile.spec.ts` covers, and without showing a pad when the device-keyboard setting is on.
- If the fix is in the shared `PuzzleKeyboard`, check the other solvers that use it for a shift of their own.

**Out**

- A redesign of the pad.

## Acceptance criteria

- [ ] **AC1**: CLS is 0 on the book cipher solve page.
  - _Verify (cli):_ `BASE=http://localhost:<port> RUNS=5 ONLY=solve-book-cipher pnpm perf:lighthouse` against a production build writes `.verification/<id>/cls-runs.json` with five zeros.
- [ ] **AC2**: The book cipher's mobile specs still pass, and so do the other pad specs if the shared pad changed.
  - _Verify (cli):_ `pnpm exec playwright test e2e/book-cipher-mobile.spec.ts e2e/book-cipher-layout.spec.ts e2e/cipher-mobile.spec.ts e2e/sudoku-mobile.spec.ts e2e/crossword-mobile.spec.ts`.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
