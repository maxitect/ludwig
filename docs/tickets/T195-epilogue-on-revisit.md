---
id: T195
title: Show a solved puzzle's epilogue again when the player comes back to it (accusation summing-up first)
milestone: M9
epic: E13
depends_on: [T185]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §5.3"]
skills: []
---

# T195: Show a solved puzzle's epilogue again when the player comes back to it

## Context

T185 added the accusation's summing-up (`accusation_puzzles.summing_up`, marked (S)) and appends it to the epilogue after a correct accusation. The epilogue appears only at the moment of solving: reopening the solved accusation shows the stamp and time but no epilogue, and the rota behaves the same. The `/snowed-in` closing text tells players the summing-up is on the accusation, so a player who comes back to read it finds nothing. The user chose to fix this in its own ticket (2026-12-01), before T186's launch.

## Scope

**In**

- A solved puzzle whose type has an epilogue (accusation, rota) shows that epilogue again on revisit, in the solved footer where it appears at the moment of solving.
- Signed in: the epilogue comes from the server for an account with a solved attempt.
- Signed out: progress is local, so the server can't confirm the solve. Use the same pattern as T185's `revealCaseClosing`: the client sends its stored answer, and the server returns the epilogue only when that answer is correct. The epilogue and summing-up never ship in the page for a player who hasn't solved the puzzle.
- Tests: the epilogue read (signed in, solved and unsolved), the signed-out reveal (right and wrong answer), and an e2e revisit of the solved accusation and a solved rota.
- SPEC §4.5 and §5.3: the solved state on revisit.

**Out**

- Trail content and wording (T185, T194).
- Home page, Desk and nav links (T186).

## Notes

- The solved footer's height budget on desktop is tight; T185 fitted the accusation's summing-up into the panel with a scroll area (`src/puzzles/_shared/use-whole-rows.ts` inset). Reuse that, and keep T189's footer CLS at 0 on the solve pages (`e2e/footer-layout-shift.spec.ts`).
- Epilogue text is a solution column (S): read it only in `load-solution.ts` or the check path, never in the play payload.

## Acceptance criteria

- [ ] **AC1**: A signed-in player who solved the accusation sees its epilogue, including the summing-up, on reopening it; an unsolved player's page has no summing-up text in its HTML or RSC payload.
  - _Verify (browser):_ solve the accusation signed in, reload, expect the summing-up under the stamp. On an unsolved account, search the page source and RSC responses for a phrase from the summing-up and expect none. Screenshots at 1280px and 390px in both themes.
- [ ] **AC2**: A signed-out player who solved it locally sees the epilogue on reopening; a wrong stored answer gets nothing.
  - _Verify (browser):_ solve signed out, reload, expect the summing-up. Tamper the stored answer, reload, expect no summing-up.
- [ ] **AC3**: A solved rota shows its epilogue on revisit the same way.
  - _Verify (browser):_ solve a library rota, reload, expect its epilogue.
- [ ] **AC4**: The solve pages' load CLS stays under 0.01.
  - _Verify (cli):_ `pnpm exec playwright test e2e/footer-layout-shift.spec.ts` passes.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ a signed-in revisit of a solved rota on the preview shows its epilogue.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
