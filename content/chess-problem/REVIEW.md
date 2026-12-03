# Chess problem legality review

These are compositions, not proof games, so each position is reviewed as a legal position rather than as a reachable one. `pnpm puzzles:verify` loads every FEN in chess.js, rejects a pawn on the first or last rank and a position with Black in check, rejects any mate in fewer moves than the stated `mateIn`, and needs exactly one key move.

All five are original, found by randomised search over small positions and kept for a clean, unique key.

| Slug | Mate in | Key | Black's best defence | Mating move |
| --- | --- | --- | --- | --- |
| `open-file` | 1 | Rxd8# | none | none |
| `no-way-out` | 1 | Nf7# | none | none |
| `a-quiet-word` | 2 | Qc6 | Ka7 | Qb7# |
| `the-king-steps-in` | 2 | Kc7 | b5 | Ra1# |
| `the-corner-office` | 2 | Qg7 | Kh4 | Qh6# or Qg4# |

`the-corner-office` has two mating second moves. SPEC section 2.4 allows duals on the later White moves, and `check` accepts either.

## Lichess dailies (T209)

365 authored dailies, 2026-12-04 to 2027-12-03, from the Lichess puzzle database (CC0, <https://database.lichess.org/#puzzles>: "Database exports are released under the Creative Commons CC0 license. Use them for research, commercial purpose, publication, anything you like."). Each file's `sourceNote` is `Lichess puzzle <id>`.

**Method** (`scripts/dev/import-lichess-mates.ts`, converter in `scripts/dev/lichess-mates.ts`):

1. Keep rows themed `mateIn1` or `mateIn2` (the type is capped at mate in 2, SPEC section 2.4) with popularity 90 or more and 2000 or more plays: 188,585 candidates.
2. Play the first move of the Lichess line on its FEN to get the position the solver sees. When Black is to move, mirror ranks, swap colours, castling rights and en passant, so White is to move.
3. Split each mate length into five equal rating bands (difficulty 1 to 5, easiest first), each shuffled by SHA-256 of `<seed>:<puzzle id>`.
4. Per date, difficulty is `dailyDifficulty(date)`; mate in 1 on difficulty 1, alternating on difficulty 2, mate in 2 on 3 to 5. Take the next candidate of that band whose game is unused and which passes this type's own `verifyChessProblem` and whose single key move equals the Lichess solution's first move.

Seed `T209`, from `2026-12-04`, 365 days. Reproduce with a decompressed `lichess_db_puzzle.csv`:

```
tsx scripts/dev/import-lichess-mates.ts <puzzles.csv> --seed T209 --from 2026-12-04
```

No two files share a game. `verifyChessProblem` is a working filter, not a formality: Lichess accepts any mating move on the last move of a line, so a mate in 1 can have more than one key. Over every 40th candidate of the pool (4,714 positions), it rejected 29, all of them mates in 1 with two or more mating moves (2.4% of the 1,195 mates in 1 sampled, for example a pawn that mates as a queen or as a rook); none of the 3,519 mates in 2 failed, and every accepted key equalled the Lichess solution's first move. An independent search (chess.js `isCheckmate`, not this type's engine) over the 365 files found one key and no shorter mate in each.

| Mate in | Difficulty | Files |
| --- | --- | --- |
| 1 | 1 | 73 |
| 1 | 2 | 37 |
| 2 | 2 | 36 |
| 2 | 3 | 73 |
| 2 | 4 | 73 |
| 2 | 5 | 73 |

Mate in 1: 110, mate in 2: 255. Like the compositions above, these are positions from real games, so they are legal positions without a separate reachability review.
