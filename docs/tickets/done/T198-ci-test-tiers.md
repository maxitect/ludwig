---
id: T198
title: Take slow visual and animation specs out of CI and run them locally
milestone: M5
epic: E1
depends_on: [T197]
migrations: false
requires_human: false
preview: false
spec: ["PLAN §5.3"]
skills: []
---

# T198: Take slow visual and animation specs out of CI and run them locally

## Context

T196 balanced the e2e shards (four shards, 7 to 9.5 minutes each on `main` run 46780772216), but every PR and every push to `main` still runs about 1340 e2e tests, and the `unit` shards take 7 to 10 minutes before e2e even starts. Much of the e2e time goes on specs that guard look and motion rather than behaviour: the landing's camera sequence and wall animations in `landing-walls.spec.ts`, screenshot and size loops in `desktop-layout.spec.ts`, and similar. The user (2026-12-02) wants those out of the CI that gates every change, while keeping the tests: "we can cut a lot of the e2e tests out (like testing the parallax animation on homepage etc) out of the CI perhaps (but keep those tests still)". The user also noted this is what T196 was meant to achieve, so this ticket has to land a clear cut in CI minutes, measured.

## Scope

**In**

- Classify every e2e spec (and, inside the big files, every `describe`) as **gate** (behaviour a broken change would ship: solving, checking, auth, saving, routing, accessibility basics, layout that blocks use) or **visual** (animation timing, frame sampling, screenshot or size sweeps, parallax, cosmetic layout at many sizes). Put the table in the report, with the time each takes from the CI timing table.
- Tag the visual tests (Playwright `tag: "@visual"` or a separate project) and exclude them from every CI run (PRs and pushes to `main`). No scheduled or `workflow_dispatch` run: the visual tier runs locally only (user, 2026-12-02: "they can just run locally for us").
- Add a `pnpm test:e2e:visual` script, and make the local ticket gate (`pnpm ticket:gates`, which runs the affected e2e specs since T163) include the visual specs when a ticket touches the files they guard (the landing, `solve-layout`, `desktop-layout` components). Say so in `docs/tickets/INSTRUCTIONS.md` so implementers and reviewers run them for such tickets.
- Re-check the shard count after the cut: fewer shards if the gate tier fits, since each shard pays about 2.5 minutes of setup.
- Look at the `unit` job: why three shards take 7 to 10 minutes, and cut it if there is an obvious cause (slow files, setup, a test that belongs in `db`).
- Report before and after: CI minutes per PR run and per `main` push, from `gh` data.

**Out**

- Deleting any test. Every visual test still runs locally, by script and through the ticket gate.
- The merge gate and apt hang (T197).

## Notes

- T196's report (`docs/tickets/reports/T196.md`) has the per-file timing table and explains `--test-list` dealing in `scripts/ci-changes.mts`.
- The landing requirements guarded today come from T140, T156, T167 and T171; a landing change must still run them before merge, which the ticket gate covers.
- Keep type-prefixed spec names so type selection still works.

## Acceptance criteria

- [ ] **AC1**: Every e2e spec is classified gate or visual in the report, with its CI time, and every visual test is tagged.
  - _Verify (cli):_ `pnpm exec playwright test --list --grep @visual` lists the visual tests; `--grep-invert @visual` lists the rest; the two counts add up to the full list.
- [ ] **AC2**: A PR that touches no guarded visual path runs no visual test, and its CI is measurably shorter.
  - _Verify (cli):_ `gh run view <run> --json jobs` on this PR's run against T196's `main` run 46780772216: total e2e job minutes and wall time before and after, in the report.
- [ ] **AC3**: The visual tier passes locally.
  - _Verify (cli):_ `pnpm test:e2e:visual` against a local production build exits 0.
- [ ] **AC4**: A ticket that touches the landing still runs the landing's visual specs before its PR.
  - _Verify (cli):_ the ticket gate's affected-spec selection for a diff touching the landing component includes the visual landing specs.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
