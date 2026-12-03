---
id: T234
title: "Move the stats and charts from the Desk to the Casebook"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3"]
skills: []
---

# T234: Move the stats and charts from the Desk to the Casebook

## Context

User request (2026-12-03): the stats on the Desk page belong in the Casebook. The Desk is the way into your puzzles; the Casebook is your record. This also prepares the content for the 3D Casebook (T235), whose pages will be the Casebook's sections.

Today the Desk renders a "Your stats" shelf (`Stats` in `src/app/(marketing)/_components/desk.tsx`: stat tiles and, past `CHARTS_MIN_SOLVES`, the D3 charts from T160 in `src/components/desk/`). The Casebook (`src/app/(app)/casebook/page.tsx`) has its own streak tiles, recent solves and per-category stats (T023).

## Scope

**In**

- The Desk no longer shows the stats shelf, and its data read no longer fetches stats or charts.
- The Casebook shows them: the stat tiles and the charts, merged with what it has, with no figure shown twice (both pages show streaks today; keep one). Choose an order that reads as a record: streaks and totals, then the charts, then per-category, then the solved list. Charts keep their `CHARTS_MIN_SOLVES` rule and their empty state.
- Move the components out of `src/components/desk/` to `src/components/casebook/` (they are no longer the Desk's), and the data reads into `getCasebook` or alongside it in `src/lib/data/`, keeping one relational query per read (CLAUDE.md, Architecture).
- The Casebook stays behind `<Suspense>`, and its footer must not jump when the charts stream in (T189's rule).
- Update SPEC §3 (what the Desk and the Casebook show) and §6.3 where it mentions the Desk's stats.
- E2E specs that look for the stats on the Desk move to the Casebook.

**Out**

- The 3D Casebook (T235).
- New statistics.

## Acceptance criteria

- [ ] **AC1**: The Desk has no stats or charts, in the scene and in the shelves fallback.
  - _Verify (browser):_ `/desk` at 1440x900 and 390x844, and with reduced motion: no "Your stats" section.
- [ ] **AC2**: The Casebook shows the tiles and charts for an account past `CHARTS_MIN_SOLVES`, and the empty state for one below it, with each figure once.
  - _Verify (browser):_ Screenshots in both themes at 1280px and 390px, for both accounts.
- [ ] **AC3**: The Casebook's footer does not move after load.
  - _Verify (browser):_ The layout-shift check used by T189's spec, on `/casebook`: CLS under 0.01.
- [ ] **AC4**: Nothing under `src/` imports the stats components from `src/components/desk/`.
  - _Verify (code):_ `grep` output.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ The preview's `/desk` and `/casebook` with an `@e2e.test` account match AC1 and AC2.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
