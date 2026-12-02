---
id: T205
title: "Authored dailies: a content file can be the daily of a date, hidden until that day"
milestone: M11
epic: E15
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §4.6", "SPEC §7.3", "SPEC §7.4", "docs/research/quick-play.md"]
skills: ["zod4", "db-trigger"]
---

# T205: Authored dailies

## Context

Dailies exist only for types with a generator: sudoku, troix and kakuro (`daily_puzzles`, T111 and T149) and the gear puzzle (`gear_daily`). T149 widened the set by two and stopped at what the cron could generate in time; hand-written types were never given dailies. The user wants a daily for the popular hand-written types too, written ahead and "invisible until their release day comes". A future `publishedAt` already hides a puzzle, but 365 dated crosswords as ordinary curated puzzles would each be prerendered and listed on one long shelf. They have to be real dailies: the 14-puzzle Daily shelf, the Desk's Today, quick play's "today's daily first" (T202). This ticket is the plumbing; the content is T206 to T209.

## Scope

**In**

- **Content meta:** an optional `daily` (`z.iso.date()`) on a content file's `meta`. A file with `daily` must not give `publishedAt`, `volume` or `volumePosition`; its publication instant is London midnight of that date, derived by the seed (`londonMidnight`), never written by hand.
- **Schema:** `daily_puzzles.generator_version` becomes nullable; null means authored. The existing check holds for non-null values. One `(type_key, date)` still has at most one daily, so an authored and a generated daily cannot collide. Migration, plus an integrity test.
- **Seed** (`scripts/seed.ts`, `upsertPuzzle` path): writes the `daily_puzzles` row in the puzzle's transaction, moves it when the file's date changes, and removes it with the file under the existing removal rules.
- **Verify** (`puzzles:verify`): two files of one type with the same `daily` date fail; a `daily` date for a type that also has a registered generator in `dailyTypes` fails.
- **Reads that assume a generated daily:**
  - `getTypeCatalogue` orders the Daily shelf by title, relying on "Daily <date>" titles. Order by the daily's date. An authored daily keeps its own title, with the date shown beside it on the shelf.
  - The Desk's Today filters on `dailyTypes`; it must show every daily dated today.
  - Audit every other reader of `daily_puzzles` and `dailyTypes` and fix or confirm each: static params, New markers, recommendations, the favourites digest (T157 must not email on every daily), `/this-week`, the Casebook.
- **Build cost:** record the time of `db:seed` and `puzzles:verify` with 400 synthetic authored dailies of the smallest type added in a scratch branch (not committed), and state both in the report beside today's figures. If `db:seed` in the Vercel build would grow by more than 60 seconds, say so in the report as a blocker for T207 to T209 and propose the fix; do not build it here.
- **SPEC §4.6 and §7.4:** authored dailies, the nullable column, the rules above.
- One fixture authored daily under the test fixtures (not in `content/`), and tests: unit for the meta schema, `db` for the seed and the readers, e2e for hidden-before and shown-on the date.

**Out**

- Any real daily content (T206 to T209).
- An archive page for dailies older than the shelf (T149 follow-up, still open).
- Generated dailies for more types (T210, T211).
- Changing `gear_daily`.

## Notes

- A daily page requested before its date answers 404 from the 60-second `unpublished` cache profile (SPEC §7.3); that already holds for generated dailies and needs no change.
- `preview: true`: migration plus build-step timing. The preview's Neon branch shows the real seed time.
- Run `pnpm db:generate`, `pnpm db:migrate`, `pnpm test` after the schema change.

## Acceptance criteria

- [ ] **AC1**: A content file with `daily` seeds a puzzle published at London midnight of that date with a `daily_puzzles` row whose `generator_version` is null.
  - _Verify (db):_ seed the fixture; `select p.published_at, d.date, d.generator_version from puzzles p join daily_puzzles d on d.puzzle_id = p.id where p.slug = '<fixture>'` returns the date, its London midnight and null. Re-seeding with a changed date moves the row; a second seed changes nothing.
- [ ] **AC2**: The meta rules are enforced.
  - _Verify (unit + cli):_ schema tests reject `daily` with `publishedAt`, with `volume`, and a malformed date; `pnpm puzzles:verify` fails, naming both files, on two same-type files with one date, and on a `daily` file for a type in `dailyTypes`; it passes without them.
- [ ] **AC3**: A future authored daily is invisible everywhere, and appears on its day.
  - _Verify (browser + api):_ with the fixture dated tomorrow: its URL returns 404, and it is absent from the type page, the Collection count, the Desk and `/play/<type>`. With it dated today: it is first on the type's Daily shelf with its own title and date, on the Desk's Today, and `/play/<type>` opens it for a player with no solves.
- [ ] **AC4**: The Daily shelf is in date order for generated and authored dailies alike.
  - _Verify (unit, db project):_ a catalogue test with authored dailies whose titles sort differently from their dates asserts newest first, 14 at most.
- [ ] **AC5**: No reader treats an authored daily as a new curated puzzle.
  - _Verify (unit, db project + code):_ tests assert an authored daily released today gets no New marker, is not a recommendation candidate and is not in the favourites digest's "new puzzle" set. The report lists every reader of `daily_puzzles` and `dailyTypes` (`grep -rn "dailyPuzzles\|dailyTypes\|daily:" src scripts`) with "changed" or "unaffected, because".
- [ ] **AC6**: Only the shelf's dailies are prerendered.
  - _Verify (cli):_ with 30 past-dated fixture dailies seeded, `pnpm build` prerenders 14 of them.
- [ ] **AC7**: The build cost of a year of authored dailies is measured.
  - _Verify (cli):_ the report gives `db:seed` and `puzzles:verify` wall times with and without 400 synthetic dailies, locally and for `db:seed` on the preview's Neon branch, and the verdict against the 60-second limit.
- [ ] **AC8**: The migration applies on the preview, and existing dailies are untouched.
  - _Verify (deploy):_ Neon MCP `run_sql` on `preview/<branch>`: `select count(*) filter (where generator_version is null), count(*) from daily_puzzles` returns 0 and the same total as production `main`.
- [ ] **AC9**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
