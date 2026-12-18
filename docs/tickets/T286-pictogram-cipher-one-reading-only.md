---
id: T286
title: "Pictogram cipher: one reading only. Fix Chalk Marks, and make puzzles:verify reject a message another word list reading fits"
milestone: M5
epic: E1
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §7.4.4 (pictogram-cipher row)"]
skills: []
---

# T286: Pictogram cipher: one reading only

## Context

A player reported (wrong-answer feedback, 17 December) that **Chalk Marks** (`content/pictogram-cipher/chalk-marks.ts`) reads as "burned" or "buried", and that they were stuck for a long time. They are right. The message is "every letter was burned except the last" with `e t a r b u x` given, so "burned" shows as `b u r ? e ?`. Its two unknown glyphs (n, d) occur nowhere else in the message, and i is not in it at all, so "buried" fits the glyphs as well as "burned" and the sentence still reads naturally. `check` accepts only "burned".

`puzzles:verify` passed it because `inferable()` in `src/puzzles/pictogram-cipher/verify.ts` is a rule of thumb, not a uniqueness proof: a word of 3+ letters with at most two unknown glyphs and half its letters known is taken to give its unknowns away. It never asks whether another word fits the same pattern. This breaks the hard rule that every puzzle has exactly one solution.

## Scope

**In**

1. **Fix the content (do this first; it can ship alone).** Add `"n"` to `given` in `chalk-marks.ts`. The word then shows as `b u r n e ?`, which only "burned" fits. Giving `"d"` instead does not fix it: `b u r ? e d` still reads "buried".
2. **Fix the verifier.** In `verifyPictogramCipher`, after the fixpoint, check every word of the message against the dictionary in `content/words.txt` (3 to 9 letters; the same list `scripts/seed-words.ts` seeds). Fail when a word other than the message's own fits:
   - the same length;
   - the given letters in the same places;
   - each unknown glyph as one letter throughout the word, different unknown glyphs as different letters, and no unknown glyph as a given letter;
   - an unknown glyph that also occurs in another word of the message keeps its letter there, so an alternative counts only if every word it changes is still in the dictionary. For a first cut it is enough to treat glyphs that occur only in the one word as free and every other unknown glyph as fixed to its letter; say which was built in the report.

   The error names the word and the alternatives, for example `"burned" also reads as: buried`. Words over 9 letters or outside the dictionary are skipped, and the report lists any skipped in the five current puzzles.
3. **Run the new check over all five pictogram puzzles** (`chalk-marks`, `first-drawing`, `margin-doodle`, `pin-men`, `scribble-pad`). Fix any other puzzle it fails with the smallest change to `given`, and confirm by reading that the alternatives it reports are real.
4. **Tests.** `verify.test.ts` gets the Chalk Marks case before the fix (fails, naming "buried") and after (passes), plus a case where an alternative is rejected because its glyph is pinned by another word.
5. Update the pictogram-cipher row of SPEC §7.4.4 to describe the dictionary check.

**Out**

- The same check for `caesar` and `keyword` (one key fixes every letter there; a separate ticket if a report says otherwise).
- Accepting both readings in `check`: the puzzle must have one answer, not two.
- Marking the report resolved in `/admin/feedback`: the owner does it after the content fix is live, since it writes to production.

## Notes

- The dictionary is read from `content/words.txt` on disk, not from the `words` table, so `puzzles:verify` keeps needing no database for this type. It is SCOWL to level 55, so it holds rare words; a reported alternative may be a word nobody would guess. That is still a second reading: fix it with a given glyph rather than allow-listing words.
- Changing `given` changes `pictogram_cipher_given_glyphs` on seed. Saved guesses for a glyph that becomes given stay in `pictogram_cipher_attempt_guesses` and are harmless; check the solver shows the given glyph over a saved guess.

## Acceptance criteria

- [ ] **AC1**: Chalk Marks has one reading.
  - _Verify (code):_ `content/pictogram-cipher/chalk-marks.ts` lists `"n"` in `given`.
- [ ] **AC2**: The verifier rejects the old Chalk Marks.
  - _Verify (unit):_ `src/puzzles/pictogram-cipher/verify.test.ts` has a test that runs `verifyPictogramCipher` on the old content and expects an error naming "burned" and "buried", and it passes.
- [ ] **AC3**: An alternative whose glyph another word pins is not reported.
  - _Verify (unit):_ a test in `verify.test.ts` with such a message passes `verifyPictogramCipher`.
- [ ] **AC4**: Every pictogram puzzle passes the new check.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0, and the report lists any `given` change made to the other four puzzles with the alternative it removed.
- [ ] **AC5**: A player who types "burned" solves Chalk Marks, and the n glyph shows as given.
  - _Verify (browser):_ seed, open `/puzzles/pictogram-cipher/chalk-marks`, confirm the n glyph is shown as given, fill the rest and Check: solved. Screenshot at 1280px and 390px in both themes.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
