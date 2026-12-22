---
id: T300
title: "A daily cipher: a short coded line every day for a year, on a weekly rotation of Caesar, keyword and pictogram"
milestone: M11
epic: E15
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §2.3", "SPEC §4.7"]
skills: []
---

# T300: A daily cipher

## Context

The ciphers are among the types players finish: in the trail the Caesar step keeps most of the players the first step sends it, and the library's book ciphers are finished by everyone who starts one. But each cipher type has five library puzzles and no daily, so a player who likes them runs out in an afternoon. The authored-daily plumbing exists (T205: a content file with `daily: "<date>"` is hidden until its day), as do a year of anagrams and crosswords made the same way.

## Scope

**In**

- **Decide the form in a short design note at the top of the report, then build it.** The starting proposal:
  - One daily cipher a day, called "Daily cipher" on the Desk's Today shelf and in quick play, backed by the existing types on a fixed weekly rotation: Caesar early in the week (easy), keyword midweek, pictogram at the weekend (hardest). No new puzzle type and no migration.
  - The plaintext is one short line, 40 to 90 letters: a remark in the show's register, a proverb, a line of advice from a detective to a constable. Original writing; nothing quoted from the show or from anything in copyright.
  - The book cipher is left out of the rotation (it needs a page of text to carry), unless the note finds a cheap daily form for it.
- **Uniqueness holds for every one.** `puzzles:verify` already proves each type's single solution; the pictogram's dictionary check from T286 applies (no second reading of any word). A line that fails is rewritten, not excepted.
- **Difficulty is graded, not guessed.** For Caesar the shift; for keyword and pictogram the letters given and the share of the alphabet the line uses. Each day's grade follows the rotation.
- **An authoring pipeline** in `scripts/dev/`, in the pattern of T206 and T208: a list of plaintexts in, dated content files out, deterministic from the date, rejecting any line that fails verify, repeats a plaintext, or is too short to be solvable by frequency.
- **A year of them**, starting the day after merge, written in batches of about thirty. The user does not review them: each batch is read back by the implementer against a written standard in the report (reads as a natural sentence, no repeated plaintext or near-repeat, nothing quoted, the grade fits the day), and the reviewer samples every batch.
- The daily shows where the other dailies show: the Desk's Today shelf, the easel's Today board, quick play's kinds, the daily digest email, This Week (T297) and the print pack's top-up if a cipher prints well.
- `dailyKinds`, share text ("Daily cipher, 3 January") and the solved footer's "Another" link treat it as one kind over three types.

**Out**

- New cipher types (Vigenère, rail fence, Playfair): list any worth adding in the report, as ideas only.
- Streak rules, which already count any daily.

## Notes

- A daily's file is in a public repository before its day, like every other authored daily; that is accepted.
- Plaintexts must be free of names of real people and of anything a player could find by searching the ciphertext.
- Run `pnpm puzzles:verify` and `pnpm db:seed` after generating; T221's skip keeps the seed fast.

## Acceptance criteria

- [ ] **AC1**: The design note states the form chosen, the rotation and the difficulty rule, and why.
  - _Verify (cli):_ The note is the first section of `docs/tickets/reports/T300.md`.
- [ ] **AC2**: 365 dated cipher files exist, one per day, following the rotation, each with one solution.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0; a unit test over the files asserts consecutive dates, the rotation, length bounds and no repeated plaintext.
- [ ] **AC3**: A daily is hidden until its London day and shows on the Today shelf, in quick play and in the digest on it.
  - _Verify (unit):_ A `db` test at 23:59 and 00:01 London on the data-access reads.
  - _Verify (browser):_ The Desk's Today shelf and `/play` on a seeded database with the clock on a day that has one; screenshots in both themes at 1280px and 390px.
- [ ] **AC4**: Solving it shares as "Daily cipher, <date>" and offers the kind's "Another" link.
  - _Verify (unit):_ `share-text.test.ts` covers the kind.
- [ ] **AC5**: Every batch was read against the written standard, and the reviewer sampled each.
  - _Verify (cli):_ The report holds the standard, the lines rejected per batch and why, and the reviewer's samples.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
