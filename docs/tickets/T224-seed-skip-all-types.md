---
id: T224
title: Seed skips unchanged files for every puzzle type
milestone: M11
epic: E15
depends_on: [T221]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.6"]
skills: []
---

# T224: Seed skips unchanged files for every puzzle type

## Context

T221 made the seed skip a content file whose stored rows already match it, but only for the types that opted in: chess-problem, anagram, crossword and the test fixture, through `readContent(db)` and, where content has defaults, `canonicalContent`. T221's review found that 351 files across 32 types are still upserted on every seed, which is most of the roughly 38 s an unchanged re-seed still takes on Neon. A generic reader can't replace the per-type hooks, because each type's `upsertContent` holds its own file-to-row mapping (FEN parsed to pieces, array index to `position`, id lookups).

## Scope

**In**

- Add `readContent` (and `canonicalContent` where needed) to every remaining puzzle type, starting with the largest: sudoku (36 files) and reverse-chess (34).
- Add a `db` test that seeds the real `content/` and asserts every file of every type is skipped on the second seed. It must fail if a type is added without the hooks.

**Out**

- Changing T221's comparison rules (undefined as null; only arrays of plain objects compared unordered; dates by ISO string).

## Acceptance criteria

- [ ] **AC1**: An unchanged re-seed of the real content skips every file.
  - _Verify (db):_ the new test.
- [ ] **AC2**: For each type, a changed field in one file updates exactly that puzzle on the next seed.
  - _Verify (db):_ one test per type, or a table-driven test.
- [ ] **AC3**: An unchanged re-seed on a scratch Neon branch from `main` is faster than with T221 alone (about 38 s).
  - _Verify (cli):_ timings in the report.
- [ ] **AC4**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
