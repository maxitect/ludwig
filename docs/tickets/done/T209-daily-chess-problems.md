---
id: T209
title: "Daily chess problem: a year of mates from the Lichess puzzle database"
milestone: M11
epic: E15
depends_on: [T205]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §2.3", "SPEC §2.4", "SPEC §4.6"]
skills: []
---

# T209: Daily chess problem

## Context

The user wants chess in quick play in place of the grid and cipher kinds. The chess problem type (mate in N, T085) has five positions, found by randomised search. Composing 365 more that way is slow. The Lichess puzzle database holds millions of rated mating positions from real games and is published for reuse. This ticket imports a year of them as authored dailies (T205).

## Scope

**In**

- **Licence first.** Read the licence statement on `database.lichess.org` for the puzzle database and quote it in the report. Proceed only if it permits reuse without restriction (it is expected to be CC0). Otherwise stop and report BLOCKED.
- **Import script**, `scripts/dev/import-lichess-mates.ts`: reads a local copy of the database CSV (downloaded by the implementer, not committed), keeps mate-in-1, 2 and 3 puzzles, converts each to this type's shape (the position after the opponent's first move in the Lichess line, colours flipped where Black mates so that White is to move, as `content/chess-problem` requires), and keeps only those that pass this type's own `verify`: a legal position, exactly one key move, no shorter mate.
- **Selection:** 365, deterministic from a seed: popular and well-rated in the database's own columns, no two from the same game, spread across mate in 1, 2 and 3 and across the Lichess rating range mapped to difficulty 1 to 5, following `dailyDifficulty(date)`.
- 365 files in `content/chess-problem/` with `daily` on consecutive dates, titled by a short neutral scheme, each with `sourceNote` naming the Lichess puzzle id.
- `content/chess-problem/REVIEW.md`: the import method, the seed, the counts per mate length and difficulty.
- SPEC §2.4 and the About page's credits: chess problem dailies come from the Lichess database.

**Out**

- Other Lichess themes (forks, endgames): this type is mate in N only.
- Committing the database or any part beyond the 365 positions.
- Reverse Chess (T212).

## Notes

- Lichess format: the FEN is the position before the opponent's move, and the first move in the list is that move; the solution starts at the second.
- Many real-game mates have duals on the first move and will fail `verify`. That is the filter working; expect to discard most candidates.
- Flipping colours means mirroring ranks and swapping case, castling rights and side to move; test it against a known position.

## Acceptance criteria

- [ ] **AC1**: The licence permits the reuse and is quoted.
  - _Verify (cli):_ the report has the licence text and its URL, fetched during the ticket.
- [ ] **AC2**: The converter is correct, including the colour flip.
  - _Verify (unit):_ tests convert a White-mates and a Black-mates Lichess row and assert the resulting FEN, mate length and key move.
- [ ] **AC3**: 365 consecutive dated problems, each with one key and no shorter mate.
  - _Verify (cli + db):_ `pnpm puzzles:verify` exits 0; `daily_puzzles` has 365 chess-problem rows spanning 364 days.
- [ ] **AC4**: The selection is reproducible, spread, and credits its source.
  - _Verify (cli + code):_ re-running the script with the recorded seed on the same CSV reproduces the same 365 slugs; `REVIEW.md` shows the counts; every file's `sourceNote` matches `Lichess puzzle <id>`.
- [ ] **AC5**: Today's problem plays from the Daily shelf.
  - _Verify (browser):_ with one dated today, solve a mate in 2 at 390px and 1280px, tap-to-move on the phone. No console errors.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
