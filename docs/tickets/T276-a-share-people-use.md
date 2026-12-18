---
id: T276
title: "A share people use: the solved footer shows the result that will be shared, Share is the main action there, and the dashboard shows shares per solve"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.5", "SPEC §7.7"]
skills: []
---

# T276: A share people use

## Context

T252 added a spoiler-free share to every solve. The share is easy to miss. The button is a `secondary` one in the solved footer, labelled "Share", and a player cannot see what it would send before pressing it. On a desktop without a share sheet it copies to the clipboard, which the label does not say.

This ticket makes the result visible and the action obvious. It prompts nobody: no dialog, no toast, nothing that appears unasked.

Read `src/components/puzzle/solve-chrome.tsx` (the solved footer), `src/components/puzzle/share-button.tsx`, `src/utils/share-text.ts`, `docs/tickets/done/T252-share-result-and-tagged-links.md` and the fit-on-one-screen tickets for the solve page (T260 and the `desk:`, `panel:` and `touch:` layouts) first.

## Scope

**In**

- **The result slip.** The solved footer shows the lines `buildShare` produces (title or daily line, time, hints, streak) as a small typed slip, the same text that will be shared. One source: the slip renders from `buildShare`'s output, so what is shown is what is sent.
- **Share is the footer's main action** (the `default` button variant; Next and the rating toggles stay as they are).
- **The label says what will happen.** "Share result" where `navigator.share` exists; "Copy result" where it does not. Decided after hydration, with no layout shift when it settles.
- **After copying**, the status line confirms and the slip marks itself as copied for a few seconds. No toast.
- **Signed out** works as now: time and "No hints", no streak line.
- **Dashboard.** `/admin/play` shows shares per solve for the range, overall and per type, from the counts it already reads. If it already shows this, say so in the report and skip it.
- **It must still fit.** The solved footer has little room on the one-screen layouts. The slip takes the place of the lines the footer already prints for time and hints; it must not add height on the `touch:` layout or push Next off screen on `panel:`.
- SPEC §4.5 for the slip and labels, §7.7 for the dashboard figure.

**Out**

- A result image or emoji grid. Types differ too much for one picture; revisit if the share rate moves.
- Sharing to a named network, or any third-party script.
- Asking a player to share. Never.

## Notes

- **Public repo:** the report states whether the rate went up or down after the merge only in words the owner can check on `/admin/play`. No counts or rates in tracked files or the PR.
- The share sheet needs the press itself, so nothing may be awaited between the press and `navigator.share` (see the comment in `ShareButton`).
- Size sweeps for the solve page are `@visual` specs and do not run in CI: run `pnpm test:e2e:visual`, and `pnpm ticket:gates` will run them for this branch.
- This is a visual change to a shared component: the implementer assesses it and the owner reviews it on the merged site; there is no human sign-off step.

## Acceptance criteria

- [ ] **AC1**: The solved footer shows the result slip, and its text equals what Share sends.
  - _Verify (browser):_ solve a daily signed in and a curated puzzle signed out; read the slip's text, stub `navigator.share` and `navigator.clipboard.writeText`, press the button and expect the same lines plus the tagged link. Screenshots in both themes at 1280px and 390px.
- [ ] **AC2**: The label is "Share result" with a share sheet and "Copy result" without, and the footer does not shift when it settles.
  - _Verify (browser):_ run both cases; compare the footer's bounding box before and after hydration.
- [ ] **AC3**: The solve page still fits on one screen in every layout it did before.
  - _Verify (cli):_ `pnpm test:e2e:visual` passes, including the size sweeps for the solved state.
- [ ] **AC4**: `/admin/play` shows shares per solve overall and per type for the chosen range.
  - _Verify (db):_ a db test seeds starts, solves and shares across two types and asserts the figures, including a type with solves and no shares.
- [ ] **AC5**: Nothing prompts a share.
  - _Verify (browser):_ solve a puzzle and wait ten seconds; no dialog, toast or banner appears, and no `shared` event is sent until the button is pressed.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
