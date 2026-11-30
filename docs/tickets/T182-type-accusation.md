---
id: T182
title: "Puzzle type: accusation (who, how and when, settled by the facts collected)"
milestone: M9
epic: E13
depends_on: [T178]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §2.3", "SPEC §4.1", "SPEC §4.2", "SPEC §5.3", "SPEC §7.4.4"]
skills: ["/new-puzzle-type", "/db-trigger", "/zod4"]
---

# T182: Puzzle type: accusation (who, how and when, settled by the facts collected)

## Context

The trail ends with an accusation: the player names who, how and when, and all three must be right. It is a puzzle type of its own so that it gets an attempt, a Solved stamp, signed-out progress and a place in the Casebook like anything else, and so a later trail (a series 3 episode, say) can reuse it.

## Scope

**In**

- A new type `accusation`, scaffolded with `/new-puzzle-type`: tables, schemas, load, check, derive, verify, solver, registry entry, sample payload, preview, tests.
- **Data model** (strict 3NF, no arrays or `jsonb`):
  - `accusation_puzzles`: `brief text` (1 to 280 characters);
  - `accusation_options`: one row per choice, with a `kind` (`who`, `how`, `when`), a position and a label; at least three per kind per puzzle;
  - `accusation_facts`: the facts in order, each with its sentence and a `source_puzzle_id` FK to `puzzles`, the step whose solution yields it;
  - `accusation_fact_eliminations` **(S)**: (fact, option), the options a fact rules out.
- **The solution is derived and never stored:** for each kind, the one option no fact eliminates. `load-solution.ts` and `check.ts` are the only readers of the eliminations.
- **Verify:** for each kind exactly one option survives all the facts; each kind has options removed by at least two different facts; no single fact reduces a kind to one option; every `source_puzzle_id` is a puzzle in the same volume at a lower position.
- **Check:** the answer is one option id per kind. Correct only when all three are right. A wrong answer says only that the accusation does not hold, never which part is wrong.
- **Solver:** the brief; three groups (Who, How, When) each a single choice; an Accuse button, disabled until all three are chosen. The attempt saves the three choices so they survive a reload. On solving, the epilogue is the summing-up: the facts in order, then the conclusion, as the rota's timeline is (T164).
- One fixture content file for tests (`__fixture`), not the trail's real accusation.
- SPEC §2.3 catalogue row, §7.4.4 table row with the (S) mark, and the type's rules in §5.3.

**Out**

- The trail's real accusation content, the case file on the landing and showing a fact on a step's solved footer (T185).
- Any server check that the source puzzles were solved. The lock is soft (T179).
- Hints for this type.

## Notes

- The fact sentences are not (S): they are shown to a player who has solved the source step. The eliminations are (S). Extend the payload leak test to assert that no elimination and nothing derivable from them reaches the client; the payload must give the options of each kind in a fixed authored order, not an order that hints at the answer.
- Guessing: with five or six options per kind there are over a hundred combinations and no partial feedback. Do not add an attempt limit.
- The registry's `epilogue` is already `string | string[]` (T164).
- The options are radio groups: one tab stop per group, arrow keys within it, and each group has a visible legend.
- Design tokens only, no rounded corners. Look at the rota's accusation control and the logic grid's "Name the liar" before drawing a new one.
- Migration ticket: serialise with any other migration in flight.

## Acceptance criteria

- [ ] **AC1**: The tables exist with their constraints and the integrity tests pass.
  - _Verify (db):_ `pnpm test --project db` passes, including tests that reject a fourth kind, an elimination pointing at another puzzle's option, and a fact whose source puzzle does not exist.
- [ ] **AC2**: Verify proves the accusation is unique and properly supported.
  - _Verify (unit):_ Vitest cases: a valid fixture passes; fixtures with two surviving options, with none, with a kind settled by one fact alone, and with a source puzzle outside the volume each fail with a message naming the rule.
- [ ] **AC3**: Check accepts only the full right answer and gives nothing away.
  - _Verify (unit):_ the right triple is correct and returns the epilogue; each triple with exactly one wrong part returns the same failure shape as a triple with three wrong parts, and no epilogue.
- [ ] **AC4**: No solution data reaches the client.
  - _Verify (unit):_ the payload leak test covers the type and passes.
- [ ] **AC5**: The solver works by mouse, touch and keyboard, and the choices survive a reload.
  - _Verify (browser):_ on the fixture puzzle: choose three, reload, the three are still chosen; accuse wrongly, then rightly; the Solved stamp and the summing-up appear. Repeat signed out. Screenshots in both themes at 1280px and 390px.
- [ ] **AC6**: The migration applies on the PR's preview.
  - _Verify (deploy):_ Neon MCP `run_sql` on the preview branch lists the four tables.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
