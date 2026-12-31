---
id: T343
title: "Reverse Chess: add T336's original deep position to The Whole Story, once a search finds no earlier publication"
milestone: M2
epic: E6
depends_on: [T335, T336]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.1", "docs/research/deep-retro.md"]
skills: []
---

# T343: One deep position for The Whole Story

## Context

T336 composed one original position that needs two moves of look-ahead, called B in `docs/research/deep-retro.md` section 11: `2NQk3/pppp1pBp/4pKp1/8/8/8/8/8 b - -`. It has a legal game and a proof, the verifier accepts it as it stands, and it does not depend on castling rights. It brings back the idea that T335 had to drop, "no move before", one move further back. The user wants it in the group (2026-12-31).

## Scope

**In**

- **First, look for an earlier publication:** the position, its mirror image and the same idea with the colours reversed, in the problem databases that can be searched online and by a web search. Record each place searched and what was asked. If it has been published, or is a close variant, stop and report it.
- The content file: FEN, answer, game in `meta.workings`, proof steps, title, difficulty, source note, and `publishedAt` Monday **18 January 2027**, the week after the group's last release.
- Its entry in `content/reverse-chess/REVIEW.md`, and its line in the idea table.
- Any test that assumes the group has seven puzzles or that 11 January is its last date.

**Out**

- More positions: T342.
- Any change to the verifier, the rules, the solver or the hub.

## Notes

- Take the game and the proof from section 11, and check both again. Write the proof for a club player: every candidate that the certificate removes is answered by a step.
- The title must not give away the idea, the piece or the capture, and must not match another puzzle's title or slug. T335's review renamed two for this.
- The hub's wording stays as it is. It says that the group is harder, and nothing more.
- The Missing Moon opens on 19 January. Nothing here depends on it.

## Acceptance criteria

- [ ] **AC1**: The report says where an earlier publication was looked for, and what was found.
  - _Verify (code):_ the reviewer repeats at least one of the searches.
- [ ] **AC2**: The puzzle verifies, and its position has one last move without castling rights.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0, and the certificate is in the report.
- [ ] **AC3**: The proof is right, complete and readable.
  - _Verify (code):_ the reviewer works through it by hand. Every candidate is answered by a step.
- [ ] **AC4**: It can be solved from the board to its proof, on desktop and on a phone, with the date set past its release.
  - _Verify (browser):_ screenshots of the solved page in both themes at 1280px and 390px.
- [ ] **AC5**: It is a 404 and is not listed before 18 January.
  - _Verify (deploy):_ on the preview.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
