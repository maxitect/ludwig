---
id: T191
title: "Stop the book cipher's page controls shifting when the touch reader layout applies after hydration"
milestone: M5
epic: E1
depends_on: [T173]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5"]
skills: []
---

# T191: Stop the book cipher's page controls shifting when the touch reader layout applies after hydration

## Context

After the fixes in T173, Lighthouse (mobile, 390×844, five runs per page, production build) gives CLS 0 on 33 of the 34 solve pages in every run. The exception is `/puzzles/book-cipher/bowerbird-nest`: CLS 0.0145 in all five runs, from one shift of `nav[aria-label="Pages"]` (the Previous/Next page controls) in `src/puzzles/book-cipher/solver.tsx`.

Lead: `reader = touch && !padWanted` comes from `useTouch()` and `usePadWanted()` (`src/puzzles/_shared/puzzle-keyboard/keyboard-store.ts`), which are `useSyncExternalStore` hooks whose server snapshot is `false`. The server render and the first client render therefore use the non-reader layout (no `touch:order-2 touch:max-h-none`, page text in its own scroller), and the reader layout applies one render later on a touch device, which moves the page text block and the controls under it. The same pattern may affect other solvers that branch on `reader`, but only the book cipher shifted in the sweep.

## Scope

**In**

- Make the touch layout of the book cipher the same before and after hydration (for example by deciding the layout in CSS with the `touch:` variant alone, so the JS state only changes behaviour, not geometry), without changing the reader and pad behaviour of `e2e/book-cipher-mobile.spec.ts`.

**Out**

- Other types (none shifted).

## Acceptance criteria

- [ ] **AC1**: CLS is 0 on the book cipher solve page.
  - _Verify (cli):_ `BASE=http://localhost:<port> RUNS=5 ONLY=solve-book-cipher pnpm perf:lighthouse` against a production build writes `.verification/<id>/cls-runs.json` with five zeros.
- [ ] **AC2**: The book cipher's mobile specs still pass.
  - _Verify (cli):_ `pnpm exec playwright test e2e/book-cipher-mobile.spec.ts e2e/book-cipher-layout.spec.ts`.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
