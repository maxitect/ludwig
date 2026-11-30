---
id: T193
title: "E2E content helper: load content files that import through the @/ alias"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §8.3"]
skills: []
---

# T193: E2E content helper: load content files that import through the @/ alias

## Context

Since T180, `content/acrostic/the-guest-register.ts` and `content/caesar/the-note-under-the-door.ts` import `src/config/trail.ts`, which imports `@/utils/london-time`. `e2e/helpers/content.ts` loads content files with a plain dynamic `import()`, which does not resolve the `@/` alias, so locally Playwright fails with `Cannot find module '@/utils/london-time'`. That breaks the acrostic and caesar `[slug]` rows of `e2e/a11y.spec.ts` and `e2e/solve-shell-mobile.spec.ts` on a local run, including on `main`. CI passed the same tests, so find out why it differs (found by T181's review).

## Scope

**In**

- Make the helper load every content file locally and in CI the same way (resolve the alias in the Playwright run, or load content through the same loader the scripts use).
- Explain in the report why CI and local runs differed.

**Out**

- Changing the trail content's imports to relative paths only to dodge the issue.

## Acceptance criteria

- [ ] **AC1**: `pnpm test:e2e e2e/a11y.spec.ts e2e/solve-shell-mobile.spec.ts` passes locally from a clean checkout of `main`.
  - _Verify (cli):_ command exits 0.
- [ ] **AC2**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
