---
id: T184
title: "Trail content: step 5 (the abandoned game, reverse chess) and step 6 (the staff rota)"
milestone: M9
epic: E13
depends_on: [T178, T179]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §1.3", "SPEC §4.6", "SPEC §5.1", "SPEC §5.3", "PLAN §5.4"]
skills: []
---

# T184: Trail content: step 5 (the abandoned game, reverse chess) and step 6 (the staff rota)

## Context

Steps 5 and 6 of The Snowed-In Case, the two that come from the show's own Reverse Chess: a position left on the lounge chessboard, and the hotel's staff rota worked backwards.

## Scope

**In**

- **Step 5, reverse chess, Mode A ("The Last Move").** A position whose only possible last move states the step's fact, as given in `docs/research/snowed-in-case.md` (for example which side moved last, so who sat at the board).
- **Step 6, rota,** with the hotel's staff as workers: brief, victim, voiced clues, an excuse per swap and the instigator (T164's fields). The fact is what the design document says the rota establishes, and its instigator relates to the final culprit as the design document states.
- Both in the `the-snowed-in-case` volume at positions 5 and 6, with `publishedAt` from `src/config/trail.ts`.

**Out**

- Schema, engine or solver changes to either type.
- The final accusation (T185). The rota's own accusation stays inside step 6.

## Notes

- **Lead-ins on the solve page (user decision, 2026-11-30).** Each step's lead-in shows on the `/snowed-in` landing (T179) and also at the top of the step's own solve page, so a player arriving by "Next in volume" or a direct link sees it. Reuse T180's lead-in component for step 5.

- Read `content/reverse-chess/REVIEW.md` before composing: it records what made earlier positions unsound or dull.
- Original positions only. No published retro problem, and nothing from the show or the Radio Times special (SPEC §10 decision 6).
- Start from the solution and add false paths (PLAN §5.4). The verifier proves uniqueness; a position the verifier takes long to prove is too deep for a festive audience, so keep Mode A and one retro-move.
- The rota's clue texts must name their rank or square, and it needs at least one spoken and one unspoken clue (`verifyRota`).
- The rota's cast is the design document's staff. Names must match the accusation's `who` options letter for letter: the two cast members on the rota are the workers `Hester Pym` and `Tobias Crane`, full names, as `victimName`, `instigatorName` and in the swaps (user decision, 2026-11-30).

## Acceptance criteria

- [ ] **AC1**: Both files exist at positions 5 and 6 of the volume and verify.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0 and lists both slugs.
- [ ] **AC2**: Each solution carries its fact, and the rota agrees with the design document on the culprit.
  - _Verify (code):_ the report quotes the last move and the rota's instigator and summing-up, next to the two facts' sentences.
- [ ] **AC3**: The chess position is original.
  - _Verify (code):_ the report states how the position was composed and that its FEN matches no file in `content/reverse-chess/` or fixture in the engine tests.
- [ ] **AC4**: Both puzzles can be solved in the browser.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set in the past, solve both, including the rota's accusation and its timeline. Screenshots of each, unsolved and solved, in both themes at 1280px and 390px.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
