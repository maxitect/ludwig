---
id: T216
title: "Reverse Chess: a curated Mode A set from filtered Lichess games"
milestone: M11
epic: E15
depends_on: [T212]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §5.1", "SPEC §4.6", "docs/research/reverse-chess-generation.md"]
skills: []
---

# T216: Curated Mode A set from filtered games

## Context

T212 showed that blind search finds no usable Mode A positions, but that real games filtered to captures and promotions that give check yield about one position with exactly one last move per 1,000 games, sound by construction. Of 50 reviewed, 12 were good, 32 weak and 6 reject (`docs/research/reverse-chess-generation.md`, sections 5 and 6). This ticket turns that into a pipeline and a first batch of content. It is sized for a first set of about 40 puzzles, not a 400-day daily. T212 found 12 good positions in about 66,000 games, with about 8 different deductions among them, so whether 40 that do not repeat exist in the budget below is the risk this ticket carries.

## Scope

**In**

- Promote `scripts/dev/gen-reverse-chess.ts` into a pipeline in `scripts/dev/` that reads a Lichess month (CC0, licence quoted in the T212 note), keeps the forcing positions with one survivor, and drops the known weak cases: fewer than 12 pieces, a repeat of an accepted structure (same moved piece, same capture or promotion, same checkers, same opening up to ply 25), and anything `trivial` by the T212 rules.
- A candidate sheet: one line per kept position with FEN, answer, motif, ply, piece count, source game id, so a person can review it quickly. Output is git-ignored.
- Review and accept at least 40 positions that meet the "good" bar of the T212 note, section 6 (the deduction takes at least two steps, is not named by the position, and is not a repeat of an accepted structure), as `content/reverse-chess/<slug>.ts` files with `meta.sourceNote` naming the Lichess game id and licence, difficulty set by hand (promotion with a double check and the opening bishop captures lower than en passant and underpromotion), and `solutionPlies` from the verifier's survivor.
- Record the accept rate after the filters and the reason for each rejection in the report. The hours a person would need stay an estimate in the T212 note unless the owner times a sample from the sheet; an agent's review time is not a measure of it.

**Out**

- A generator, a daily or any registration of dailies.
- Modes B, C and D.
- Changing the engine, the verifier or the solver.
- Positions from a source other than Lichess games.

## Notes

- Every kept position is reachable by construction (it comes from a real game), so the manual legality review that `REVIEW.md` records for hand-made positions is replaced by the game id.
- Read a recent month rather than 2013: the 2013 games are early-era and the T212 pool is two clusters (opening bishop captures, long queen promotions). Cap how many positions of one structure are accepted so the shelf is not one idea repeated.
- Keep CPU bounded: about 36 games a second per core, so the budget is 500,000 games, about 4 core-hours. At the T212 rate that is about 90 good positions if none repeated, which leaves room for repeats. If the budget gives fewer than 40, stop, report the count and the motif spread, and do not lower the bar to reach the number. Run it once and keep the sheet outside the repo.
- Each new content file raises `puzzles:verify` and seed time; check both against the budget.

## Acceptance criteria

- [ ] **AC1**: The pipeline reads a Lichess month and writes a candidate sheet with the structure filters applied.
  - _Verify (cli):_ the command, games read, positions kept, positions after filters, kept per 1,000 games and per core-minute, in the report.
- [ ] **AC2**: At least 40 accepted positions are content files, each proven to have exactly one last move and each meeting the "good" bar.
  - _Verify (cli):_ `pnpm puzzles:verify` passes with the new files; the report lists each slug with its motif, source game id and one line giving the deduction.
- [ ] **AC3**: The set has variety.
  - _Verify (code):_ a count by motif and by piece count in the report, with no motif above 40% of the set.
- [ ] **AC4**: The accept rate is measured.
  - _Verify (cli):_ the report gives candidates after filters, accepted, and a count of rejections by reason.
- [ ] **AC5**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
