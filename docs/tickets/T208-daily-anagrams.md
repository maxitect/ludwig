---
id: T208
title: "Daily anagram: a year of dated anagrams"
milestone: M11
epic: E15
depends_on: [T205]
migrations: false
requires_human: true
preview: false
spec: ["SPEC §2.3", "SPEC §4.6"]
skills: []
---

# T208: Daily anagram

## Context

The anagram is among the most played word games and has five puzzles. It is the cheapest type to write: an answer, a one-line definition hint and a scramble seed. This ticket writes a year of them as authored dailies (T205).

## Scope

**In**

- 365 anagrams in `content/anagram/`, each with `daily` on consecutive dates from the Monday after the expected merge.
- **Answers:** single words and short phrases a general solver knows, 5 to 12 letters, from the allow-list T206 builds if it has merged, otherwise from `content/words.txt` filtered by the implementer with the filter described in the report. No answer twice, none already used by a curated anagram, and none that is an answer in a crossword daily within 7 days of it.
- **Hints:** original, one sentence, in the register of the existing five ("Spans a river, or a card game for four."). A hint never contains the answer or a word sharing its root.
- **One answer only:** an answer whose letters also spell another allow-list word is not used unless the hint excludes the other; a verify rule enforces the first half and lists the exceptions with their hints for review.
- **Difficulty** by length and letter pattern, following `dailyDifficulty(date)` so the week varies.
- `content/anagram/DAILIES-REVIEW.md`: date, answer and hint for all 365.

**Out**

- A generator. The answers could be generated; the hints cannot.
- Themed dates.

## Notes

- Check `src/puzzles/anagram/verify.ts` for what is already enforced.
- `requires_human`: the user skims the review sheet (one line per puzzle).

## Acceptance criteria

- [ ] **AC1**: 365 consecutive dated anagrams seed and are hidden until their dates.
  - _Verify (db + api):_ `daily_puzzles` has 365 anagram rows spanning 364 days; a future one's URL returns 404.
- [ ] **AC2**: No repeated answer, no hint leaking its answer, no unexcused second solution.
  - _Verify (unit + cli):_ verify tests for each rule; `pnpm puzzles:verify` exits 0 and prints the list of multi-solution exceptions, each with its hint.
- [ ] **AC3**: Today's anagram plays from the Daily shelf and from `/play/anagram`.
  - _Verify (browser):_ with one dated today, solve it at 390px and 1280px. No console errors.
- [ ] **AC4**: The user has accepted the review sheet.
  - _Verify (human):_ verdict recorded in the report.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
