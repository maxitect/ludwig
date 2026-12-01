---
id: T189
title: "Stop the footer jumping when a page's streamed content arrives (landing, Desk, this week, casebook, settings, board-only solve pages)"
milestone: M5
epic: E1
depends_on: [T173]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.3 Cache Components", "SPEC §6"]
skills: ["vercel:next-cache-components"]
---

# T189: Stop the footer jumping when a page's streamed content arrives

## Context

The site health sweep of T173 (`docs/research/site-health-audit.md`, finding F5) found that on desktop viewports the footer (`body > footer`, `src/components/shell/site-footer.tsx`) moves about 330 ms after load on pages whose body streams in behind a `<Suspense>` fallback of a different height. Per-load CLS, Chromium, 1440×800 and 1280×650, no throttling, production build:

| Route | CLS | Notes |
|---|---|---|
| `/` (landing) and `/desk` | 0.122 to 0.151 | over 0.1 ("needs improvement") |
| `/this-week` | 0.085 to 0.135 | signed in and out |
| `/settings` | 0.044 to 0.078 | signed in |
| `/casebook` | 0.027 to 0.055 | signed in |
| `/sign-in`, `/sign-up` | 0.003 to 0.026 | |
| `anagram`, `odd-one-out` solve pages | 0.016 to 0.022 | board-only: the content is shorter than the `min-h-dvh` fallback in `src/app/(app)/puzzles/[type]/[slug]/page.tsx` |

Phone and tablet viewports were clean on first load. The raw rows are in `.verification/T173/site-health-chromium.json` (not committed; re-run `pnpm tsx scripts/dev/audit-site-health.mts --only landing,desk,this-week,casebook,settings,sign-in,sign-up,solve-anagram,solve-odd-one-out`).

The signed-in type pages (`/puzzles/<type>`) also shift 0.01 to 0.043 on client navigation (the `div.flex.flex-col.gap-10` shelf block moves when the solved badges and favourites resolve). It is below the threshold, so it is in scope only if the same fix covers it.

## Scope

**In**

- For each route above, find what changes height when the streamed content replaces the fallback, and make the fallback (or the shell around it) the same height as the result at every viewport, without a fixed height that is wrong at other sizes.
- A check in `e2e/` (or the site health script) that asserts load-time CLS stays under 0.01 on the routes above.

**Out**

- The solve-page header and mono-font shifts and the prefetch hang (fixed in T173).
- Lighthouse scores other than CLS (T069, T142).

## Acceptance criteria

- [ ] **AC1**: The footer does not move after first paint on the routes above.
  - _Verify (cli):_ `pnpm tsx scripts/dev/audit-site-health.mts --only landing,desk,this-week,casebook,settings,sign-in,sign-up,solve-anagram,solve-odd-one-out` against a production build shows load CLS under 0.01 in every row, five runs.
- [ ] **AC2**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
