---
id: T190
title: "Find out why the type page's visitType Server Action POST is aborted when the visitor moves on"
milestone: M5
epic: E1
depends_on: [T173]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.7"]
skills: []
---

# T190: Find out why the type page's `visitType` POST is aborted when the visitor moves on

## Context

The site health sweep of T173 (`docs/research/site-health-audit.md`, finding F6) saw `POST /puzzles/<type>` end `net::ERR_ABORTED` on 31 of the 34 type pages, signed in only (about 190 rows across the four viewports and both themes, on first load and on client navigation). The initiator is the Server Action `409eccef9b46` called from the client chunk `/_next/static/chunks/3up4mci_q3i_u.js`, which is `visitType` in `src/lib/actions/favourites.ts`, fired from `VisitRecorder` (`src/components/puzzle/visit-recorder.tsx`) in a `useEffect` after hydration.

The sweep waits until no request is pending (up to 5 s) and then 0.8 s before it leaves the page, so a POST that is still in flight at that point took longer than about 1 s, or started late. If it is that slow, a visitor who leaves within a second or so loses the "recently visited" record, and the abort is a lost write. It was not investigated: the cause could be a slow `visitType` (database round trip on a cold Neon compute), a refresh that the action triggers, or only the sweep's own navigation.

## Scope

**In**

- Reproduce with a signed-in account on a production build, record how long the POST takes (server time and browser time) and what it triggers afterwards (a router refresh, a revalidation).
- Name the cause. Fix it if it is a small change (for example `keepalive`, or moving the write server-side where the page already knows the visitor); otherwise write down the decision.

**Out**

- The favourites and New markers behaviour itself (T154).

## Acceptance criteria

- [ ] **AC1**: The cause is named with a timing trace.
  - _Verify (browser):_ a signed-in visit to a type page, then leaving after 100 ms, 500 ms and 2 s, shows whether the visit is recorded (a `user_type_visits` row for the type), with the POST's duration for each.
- [ ] **AC2**: A visitor who leaves quickly still has the visit recorded, or the report explains why that is acceptable.
  - _Verify (db):_ the row exists after the 100 ms case.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
