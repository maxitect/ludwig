---
id: T185
title: "Trail finale: the accusation content, the case file and the finished trail"
milestone: M9
epic: E13
depends_on: [T179, T180, T182, T183, T184]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §5.3"]
skills: []
---

# T185: Trail finale: the accusation content, the case file and the finished trail

## Context

With the six clue puzzles and the accusation type in place, this ticket joins them: the trail's own accusation as step 7, the facts appearing as the player earns them, and what the landing shows when the case is closed.

## Scope

**In**

- **Step 7 content,** `content/accusation/<slug>.ts`: the brief, the who, how and when options, the six facts each pointing at its source step, and the eliminations, all from `docs/research/snowed-in-case.md`. Volume position 7, `publishedAt` from `src/config/trail.ts` (the air date).
- **The case file** on `/snowed-in`: under the step list, the facts of the steps the player has solved, in step order, in John's voice. Unsolved steps show nothing, not a blank line. Signed-out players get it from local progress.
- **A fact on the solved footer.** When a trail step is solved, its footer shows the fact it yields ("For the case file: …") and a link back to `/snowed-in`, alongside the existing "Next in volume".
- **The finished trail.** When step 7 is solved the landing shows the design document's closing text and the Solved stamp over the case. No share buttons, no confetti.
- A data read for the facts by source puzzle. Fact sentences only; never the eliminations.
- Tests for the read, the case file's three situations (none, some, all solved) and the footer.
- SPEC §5.3 (case file, footer line, finished state) and §4.5 (the footer line).

**Out**

- Changes to the accusation type itself (T182). If the real content shows a flaw in the type, fix it here only if it is a bug; report anything larger.
- Home page, Desk and nav links (T186).

## Notes

- A fact is shown only after its step is solved, but the lock is soft and signed-out progress is local, so the server cannot enforce that. The fact sentences may therefore be fetched by anyone who asks for them. That is accepted. The eliminations stay (S).
- The summing-up after the accusation comes from the accusation's epilogue (T182). Do not write a second summing-up on the landing.
- The six clue steps must each exist when this ticket's content is seeded: `verify` requires every source puzzle to be in the volume.
- The step list's cached part and the player's part are split as in T179. The case file depends on the player and sits behind `<Suspense>`.

## Acceptance criteria

- [ ] **AC1**: The accusation content verifies against the six steps.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0 and lists the accusation slug; the volume has positions 1 to 7.
- [ ] **AC2**: The whole trail can be played from first step to closed case, signed out.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set in the past and empty local storage, start at `/snowed-in`, solve steps 1 to 6 following the page's links only, make a wrong accusation, then the right one. The landing ends in the finished state. Screenshots of the landing after steps 0, 3, 6 and 7, in both themes at 1280px and 390px.
- [ ] **AC3**: The case file shows exactly the facts of the solved steps.
  - _Verify (unit + browser):_ the component test covers none, some and all; in the browser run above the case file after step 3 has three facts.
- [ ] **AC4**: Progress carries into an account.
  - _Verify (browser):_ after solving three steps signed out, sign up with an `@e2e.test` address; the landing still shows three solved steps and three facts.
- [ ] **AC5**: The eliminations never reach the client.
  - _Verify (unit):_ the facts read's test asserts its exact column list, and the payload leak test passes.
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ merge into `trail-preview` (T181) and repeat AC2's first and last screenshots on that deployment.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
