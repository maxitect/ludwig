---
id: T333
title: "Reverse Chess: last moves proved from the whole history of the game, with the proof shown once solved"
milestone: M2
epic: E6
depends_on: [T328]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §5.1", "SPEC §7.4.4", "docs/research/deep-retro.md"]
skills: [db-trigger]
---

# T333: Last moves proved from the whole history

## Context

Players who know retro problems called the Reverse Chess shelf a warm-up: every answer is found by looking one move back. T328 built and tested rules that reason about the whole game (captures counted, pieces that never left home, pieces that must have been promoted, a side that would have had no move before). It advised against a shelf of deep positions, because its searches found only about three ideas. The user has chosen a short set on those ideas (2026-12-31).

This ticket lets the site hold such a puzzle: `puzzles:verify` accepts it, the solve page explains it once solved, and the hub has a place for it. T335 chooses and writes the puzzles.

## Decisions

1. **Mode A only.** A puzzle of this kind is an ordinary `last_move` puzzle. Same tables for the position and the answer, same solver, same check (the answer must equal the authored move).
2. **The verifier uses the new rules only where it must.** If the current rules leave one last move, nothing changes. If they leave more, `certify` (`deep-retro.ts`) runs at depth 2 or less. It must leave exactly one survivor, equal to the authored move, without running out of its budget.
3. **The game is part of the proof, and is replayed by machine.** The rules show that there is *at most* one last move. That there is one rests on the position being reachable. So a puzzle that needs the new rules must give a game from the starting position in `meta.workings` (authoring only, never seeded), and the verifier replays it with chess.js: it must end at the puzzle's position, and its last move must be the answer. A missing or wrong game fails verification. There is no exception for published problems (user, 2026-12-31).
4. **The written proof is stored as ordered steps** in a new child table, `reverse_chess_proof_steps`: `puzzle_id`, `position`, `body` (1 to 400 characters), primary key `(puzzle_id, position)`, positions from 1 with no gaps. All of it is **(S)**: the text names the answer. No arrays, no text blob.
5. **The steps say which puzzles these are.** Verification requires at least two steps when the new rules were needed, and refuses steps when they were not. So the hub's group and the extra line in the rules come from whether steps exist, and no flag is stored.
6. **Shown only after a correct answer,** as the `epilogue` list the rota already uses, and again on a later visit (T195). A wrong answer says only that it is wrong, as now.

## Scope

**In**

- `verify.ts`: decisions 2 and 3, with errors that name the candidates left, or say that the game does not replay. The "manual legality review required" line is not printed for a puzzle whose game was replayed.
- The table, its migration, relations, `contentSchema` (`proofSteps`, optional), seed upsert, `load-solution.ts` and `check.ts`.
- The payload gains one boolean that says the puzzle needs the whole history, derived in `load.ts` from the existence of steps. It carries no text and no count.
- `src/puzzles/rules.ts`: for these puzzles, one more line in "How to play", in plain words. For example: "Looking one move back is not enough here. Count what has been taken, and ask how each piece could have got where it stands."
- The hub: a group on `/reverse-chess` after The Last Move, easiest first, absent while it is empty. It is part of Mode A and takes no mode letter. Suggested name: **"The Whole Story"**. The implementer may choose a plainer one, and the user may change it later.
- SPEC §5.1 (the rules, the replayed game, and the sentence "Full retrograde legality is not computed" rewritten to say what is), §4.5 if the epilogue's text there lists types, and §7.4.4.
- One test puzzle in `src/puzzles/reverse-chess/fixtures/`, never in `content/`.

**Out**

- The published puzzles: T335.
- Unwind and Proof Game. Unwind accepts any chain that reaches its goal, so the rules would also have to run in the browser. Nothing needs that yet.
- New questions ("which piece is promoted?", "can White castle?", the fifty-move claim).
- Any change to a rule in `deep-retro.ts`. If one has to change, run its soundness test again.

## Notes

- **Read first:** `docs/research/deep-retro.md` sections 2 to 6, and `docs/tickets/reports/T328.md`.
- **Keep the rules off the page.** `deep-retro.ts` is used by the verifier alone. The solver must not import it, or the browser could work out the answer.
- **A wrong answer can look legal.** For these puzzles several moves pass the browser's legality check, and only the server knows which is right. Check that nothing in the solver tells the player that a legal take-back is the answer.
- The epilogue is rebuilt from the saved attempt, signed in and signed out (`getEpilogueFromState`, `revealEpilogue`). Test both.
- Proof steps are rows nobody else references, so the seed may delete and insert them again (the T072 rules).
- Existing puzzles, the trail's step 5 among them, must verify and solve exactly as before.

## Acceptance criteria

- [ ] **AC1**: The verifier accepts a last move that only the new rules can settle, and refuses it when it should.
  - _Verify (unit):_ tests with a kept position from `fixtures/deep-retro-kept.json` and one look-ahead position: each passes with its game and steps. Each fails with no game, with a game that ends elsewhere, with a game whose last move is not the answer, with no steps, and with a different authored move. A position that the rules leave with two survivors fails.
- [ ] **AC2**: Existing puzzles are unaffected.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0, and `git diff origin/main --stat -- content` is empty.
  - _Verify (unit):_ steps on a puzzle that the current rules already settle are refused.
- [ ] **AC3**: The database holds the steps in order and refuses bad ones.
  - _Verify (db):_ tests insert a gap, a zero position, an empty body and a body over 400 characters, and each is refused.
- [ ] **AC4**: No proof text reaches the client before a correct answer.
  - _Verify (db):_ the payload leak test covers the steps, and the strict payload schema refuses them. A wrong answer's result holds `{ correct: false }` and nothing else.
- [ ] **AC5**: The proof appears on solving and again on a later visit, signed in and signed out.
  - _Verify (browser):_ a spec with the test puzzle published in the ticket's own database. Screenshots of the solved page in both themes at 1280px and 390px.
- [ ] **AC6**: The hub shows the group only when it has a puzzle, and a puzzle there is not also listed under The Last Move.
  - _Verify (browser):_ screenshots of `/reverse-chess` with and without the test puzzle, in both themes at 1280px and 390px.
- [ ] **AC7**: The rules are not in the page's JavaScript.
  - _Verify (cli):_ after `pnpm build`, a search of `.next/static/chunks` for `no-earlier-move` finds nothing.
- [ ] **AC8**: The migration applies on the preview, and Reverse Chess works there as before.
  - _Verify (deploy):_ the preview builds, and `/reverse-chess` and one existing puzzle answer 200.
- [ ] **AC9**: SPEC §5.1 and §7.4.4 describe what is built.
  - _Verify (code):_ read the diff.
- [ ] **AC10**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
