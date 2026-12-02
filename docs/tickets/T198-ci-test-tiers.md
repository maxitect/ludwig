---
id: T198
title: Run slow visual and animation specs on a schedule, not on every PR and push
milestone: M5
epic: E1
depends_on: [T197]
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T198: Run slow visual and animation specs on a schedule, not on every PR and push

## Context

T196 balanced the e2e shards (four shards, 7 to 9.5 minutes each on `main` run 46780772216), but every PR and every push to `main` still runs about 1340 e2e tests, and the `unit` shards take 7 to 10 minutes before e2e even starts. Much of the e2e time goes on specs that guard look and motion rather than behaviour: the landing's camera sequence and wall animations in `landing-walls.spec.ts`, screenshot and size loops in `desktop-layout.spec.ts`, and similar. The user (2026-12-02) wants those out of the CI that gates every change, while keeping the tests: "we can cut a lot of the e2e tests out (like testing the parallax animation on homepage etc) out of the CI perhaps (but keep those tests still)". The user also noted this is what T196 was meant to achieve, so this ticket has to land a clear cut in CI minutes, measured.

## Scope

**In**

- Classify every e2e spec (and, inside the big files, every `describe`) as **gate** (behaviour a broken change would ship: solving, checking, auth, saving, routing, accessibility basics, layout that blocks use) or **visual** (animation timing, frame sampling, screenshot or size sweeps, parallax, cosmetic layout at many sizes). Put the table in the report, with the time each takes from the CI timing table.
- Tag the visual tests (Playwright `tag: "@visual"` or a separate project) and exclude them from the PR run and the `main` push run.
- Run the visual tier on a schedule (nightly on `main`) and on manual `workflow_dispatch`, with failures visible (a failed scheduled run is red on `main`'s Actions page). Add a `pnpm test:e2e:visual` script so a ticket that touches the landing or layout can run it locally, and teach `scripts/ci-changes.mts` to run the visual tier on a PR when that PR touches the files those specs guard (the landing, `solve-layout`, `desktop-layout` components).
- Re-check the shard count after the cut: fewer shards if the gate tier fits, since each shard pays about 2.5 minutes of setup.
- Look at the `unit` job: why three shards take 7 to 10 minutes, and cut it if there is an obvious cause (slow files, setup, a test that belongs in `db`).
- Report before and after: CI minutes per PR run and per `main` push, from `gh` data.

**Out**

- Deleting any test. Every test still runs somewhere (scheduled, manual or path-triggered).
- The merge gate and apt hang (T197).

## Notes

- T196's report (`docs/tickets/reports/T196.md`) has the per-file timing table and explains `--test-list` dealing in `scripts/ci-changes.mts`.
- The landing requirements guarded today come from T140, T156, T167 and T171; a landing change must still be able to run them before merge, which the path trigger covers.
- Keep type-prefixed spec names so type selection still works.

## Acceptance criteria

- [ ] **AC1**: Every e2e spec is classified gate or visual in the report, with its CI time, and every visual test is tagged.
  - _Verify (cli):_ `pnpm exec playwright test --list --grep @visual` lists the visual tests; `--grep-invert @visual` lists the rest; the two counts add up to the full list.
- [ ] **AC2**: A PR that touches no guarded visual path runs no visual test, and its CI is measurably shorter.
  - _Verify (cli):_ `gh run view <run> --json jobs` on this PR's run against T196's `main` run 46780772216: total e2e job minutes and wall time before and after, in the report.
- [ ] **AC3**: The visual tier runs on a schedule and on demand, and passes.
  - _Verify (cli):_ a `workflow_dispatch` run of the visual tier on the branch is green.
- [ ] **AC4**: A PR that touches the landing still runs the landing's visual specs.
  - _Verify (cli):_ `scripts/ci-changes.mts` output for a diff touching the landing component includes the visual landing specs.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
