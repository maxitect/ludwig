---
id: T179
title: "Trail plumbing: the air-date anchor, the volume, the /snowed-in landing and the soft lock"
milestone: M9
epic: E13
depends_on: [T178, T187]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §4.3", "SPEC §4.6", "SPEC §5.3", "SPEC §7.4", "SPEC §7.7"]
skills: []
---

# T179: Trail plumbing: the air-date anchor, the volume, the /snowed-in landing and the soft lock

## Context

The Snowed-In Case (PLAN §3 M9, design in `docs/research/snowed-in-case.md`) is seven steps released one a day, the last on the day the Christmas special airs. The air date is not announced, so every date derives from one value. A trail is a volume: `volume_position` gives the order and "Next in volume" already links one step to the next.

## Scope

**In**

- **The anchor.** `src/config/trail.ts` already holds the air date and the step-date function (T187). This ticket adds the override: an optional environment variable `TRAIL_AIR_DATE` (ISO date, validated in `src/env.ts`) overrides the constant, so a preview can open the whole trail by setting a past date. Production does not set it.
- **The volume.** `the-snowed-in-case` in `content/lookups.ts`, with an existing cover.
- **Content dates.** A trail content file sets `publishedAt` from the config function, not a literal. Confirm `db:seed`, `puzzles:verify` and `scripts/format-content.ts` accept that, and fix whichever does not.
- **A data read** in `src/lib/data/` returning the trail's steps in order, including steps not yet published: position, type key, slug, title and release date. No payload and nothing marked (S).
- **The landing,** `/snowed-in`. The route is the teaser page from T187 (premise, engraving, suspects, reminder form). This ticket adds the seven steps as a numbered list, below the premise and above the suspects, and replaces the teaser's "first clue opens on" line once step 1 is released. A step is in one of four states:
  - _not released:_ its number and "Opens 21 December", no link and no title;
  - _locked:_ released, but the step before it is not solved; title shown, no link;
  - _open:_ a link to the solve page;
  - _solved:_ the link plus the Solved mark.

  Solved state comes from the account when signed in and from `localStorage` when not (T020's store). The lock is soft: it is a property of this page only, and a step's own URL opens for anyone once it is released.
- **Release at the page level.** A step not yet released answers 404 at its URL, as any unpublished puzzle does.
- Tests: the date function (anchor, override, all seven steps); the read (unpublished steps included, no solution columns selected); the four states.
- SPEC: a new §5.3 "Trails" (the anchor, the volume, the states, the soft lock), the route in §3, `TRAIL_AIR_DATE` in §7.5.

**Out**

- Puzzle content (T180, T183, T184, T185). Build against fixture content in tests; the landing must render with no steps seeded.
- The case file of collected facts and the finished-trail state (T185).
- Links to the trail from the home page, the Desk and the nav. They exist from T187; T186 updates the cards once clues are open.
- A server-enforced lock or an account requirement. Decided against on 2026-11-30.

## Notes

- Read the Cache Components guide before writing the route. The step list is session-independent and goes under `use cache` with `cacheTag("puzzles")`; the solved and locked states depend on the player and sit behind `<Suspense>`.
- Release is by `published_at` and the shared reads cache for an hour (SPEC §7.7, T172), so the landing can show yesterday's states for up to an hour after London midnight. That is accepted and the SPEC section says so. Do not add a midnight revalidation.
- Trail puzzles belong to a volume, so they also appear on their type pages and get "Next in volume" for free. Check that "Next in volume" does not link to a step that is not released yet.
- Changing the air date moves `published_at` on rows that already exist. `db:seed` updates in place (T072); confirm with a test that moving the anchor forward hides a step that was visible.
- **From T178's design document, two follow-ups this ticket owns:**
  - Thorne's ledger line loses its ending. In `SUSPECTS` (`src/config/trail.ts`) it becomes "Cut out of his father's firm. They quarrelled at dinner", without "; the obvious suspect". Update anything that renders or tests the old text.
  - The lead-in text for a trail step. Only the rota has a `brief` field; the acrostic, Caesar, spot the difference, gear train and reverse chess (steps 1 to 5) have none, and their lead-ins are written in the design document. Show a step's lead-in from the trail's own data, for example on the landing beside the open step or above the solver on a trail step's page. Do not change the five types' schemas. T180, T183 and T184 put their lead-ins where this ticket decides.
- No rounded corners, tokens only. The step list is a `paper-sheet`; reuse the Solved stamp and the existing locked or disabled treatment if there is one.

## Acceptance criteria

- [ ] **AC1**: Step dates derive from the anchor and the override.
  - _Verify (unit):_ Vitest: with `TRAIL_AIR_DATE=2026-12-31` they fall on 25 to 31 December; a malformed value fails env validation.
- [ ] **AC2**: The landing shows each of the four states correctly.
  - _Verify (browser):_ with fixture steps seeded and the anchor set so that three steps are released, `/snowed-in` signed out shows step 1 open, steps 2 and 3 locked and steps 4 to 7 with their opening dates and no titles. Solve step 1; step 1 is solved and step 2 is open. Screenshots in both themes at 1280px and 390px.
- [ ] **AC3**: A released step's URL opens without the previous step solved, and an unreleased one answers 404.
  - _Verify (api):_ `curl -s -o /dev/null -w "%{http_code}"` on a released step returns 200 and on an unreleased step returns 404.
- [ ] **AC4**: Moving the anchor re-dates existing rows.
  - _Verify (db):_ seed, change the anchor by one day, seed again; `select slug, published_at from puzzles` for the volume shows every date moved by one day and no attempt rows lost.
- [ ] **AC5**: The trail read returns no solution data and no payload.
  - _Verify (unit):_ the read's test asserts its exact column list.
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ `vercel curl --yes --deployment <preview-url> /snowed-in` returns 200 and the page lists seven steps.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
