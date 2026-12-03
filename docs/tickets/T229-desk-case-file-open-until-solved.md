---
id: T229
title: "A case file stays open until its puzzles are solved: the report unfolds as you crack it, and CLOSED comes last"
milestone: M12
epic: E16
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §4.6", "SPEC §6.3"]
skills: ["/db-trigger"]
---

# T229: A case file stays open until its puzzles are solved

## Context

User report (2026-12-03): they solved the anagram under the calendar pad, which unlocked the left-top drawer. Opening the case file inside (The Pawnbroker's Window) showed a closed case: a red CLOSED stamp on the folder, a report ending "An arrest was made... Case closed.", and a list of "the puzzles that cracked the case". They had solved none of those puzzles. A case should not be closed until the player has cracked it.

What happens today:

- `drawFolder` in `src/components/desk/desk-scene/sheet-art.ts` always draws the CLOSED stamp.
- `getDeskDrawers` (`src/lib/data/desk-drawers.ts`) sends every paragraph of the report once the drawer is open.
- `CaseFileDialog` (`src/components/desk/desk-scene/drawer-list.tsx`) always says "The police report, and the puzzles that cracked the case."

The case's three puzzles are `content/caesar/the-note-by-the-till.ts`, `content/knights-knaves/four-at-the-counter.ts` and `content/napkin-maths/the-pawn-tickets.ts`. The report's paragraphs 4, 5 and 6 each describe one of them being solved, and paragraph 7 is the arrest.

## Scope

**In**

- **The report unfolds with the player's progress.** In `content/desk.ts`, each paragraph of a case file can name what reveals it:
  - nothing: always shown (the opening facts: the theft, the people, the scene);
  - one of the case's puzzle positions: shown once that puzzle is solved;
  - the whole case: shown once every puzzle in the case is solved (the closing, "Case closed.").
- Tag The Pawnbroker's Window: paragraphs 1 to 3 always show, 4 to 6 each follow their puzzle, and 7 closes the case. Rewrite a paragraph if it reads badly when it shows on its own or out of order, since the player can solve the puzzles in any order.
- **The schema holds the reveal rule** in 3NF (`.claude/rules/database.md`): no jsonb, no polymorphic FK. A paragraph revealed by a puzzle must point at a puzzle that belongs to the same case file, and the database enforces that. Pick the shape (for example a nullable `reveal_position` plus a `closes_case` flag with a check that they are exclusive, and a composite FK to the case's hidden puzzles) and record it in SPEC.
- **Unrevealed paragraphs never reach the client.** They are absent from the HTML and the RSC payload, as a locked drawer's contents are (T219). The derivation is a pure function next to `src/lib/desk-locks.ts`, with unit tests.
- **An open case looks open.**
  - The folder on the drawer floor has no stamp while the case is open. Once it is closed, it gets the red CLOSED stamp it has today.
  - The dialog's description says the case is open and lists the puzzles as leads still to follow. Each puzzle shows whether it is solved, as now. When the case is closed, the description reads as it does today.
  - The drawer list's button for the folder says whether the case is open or closed ("Case file: The Pawnbroker's Window, open").
- `puzzles:verify` fails a paragraph revealed by a position the case does not have, and a case with no closing paragraph.
- Update SPEC §6.3 (the drawers) and the desk-content paragraph in SPEC §4.6 to describe the reveal rule.

**Out**

- New case files or new puzzles.
- Changing how drawers unlock (T219).

## Notes

- Solved means a completed attempt by this account, read the same way `getDeskDrawers` reads solves for the hidden-puzzle ticks today.
- The texture cache must key the folder on its open or closed state, or a player who closes the case mid-session keeps seeing the old folder.
- Not a three.js modelling ticket: the only scene change is the folder's printed texture. A Sonnet implementer is fine. The desk specs it touches are `@visual`; `pnpm ticket:gates` runs them.

## Acceptance criteria

- [ ] **AC1**: With the drawer open and no case puzzle solved, the report shows only the always-shown paragraphs, the folder has no stamp, and the dialog calls the case open.
  - _Verify (browser):_ Sign in as a fresh account, solve `under-the-pad`, open the left-top drawer and the folder. Screenshot the folder and the dialog in both themes at 1280px.
- [ ] **AC2**: Solving one case puzzle reveals its paragraph and no other.
  - _Verify (browser):_ Solve `four-at-the-counter` only; reopen the dialog; the statements paragraph shows and the cipher, pawn-book and closing paragraphs do not.
- [ ] **AC3**: Unrevealed paragraphs are not in the page's HTML or RSC payload.
  - _Verify (api):_ `curl` the Desk with the session cookie (HTML and `RSC: 1`), and `grep` for the closing paragraph's text and an unrevealed paragraph's text: no match. After every case puzzle is solved: both match.
- [ ] **AC4**: With all three puzzles solved, the closing paragraph shows, the folder carries the CLOSED stamp, and the dialog reads as a closed case.
  - _Verify (browser):_ Screenshots in both themes.
- [ ] **AC5**: The database refuses a paragraph revealed by a puzzle that is not in its case, and refuses a paragraph that is both position-revealed and closing.
  - _Verify (db):_ `BEGIN; INSERT ...; ROLLBACK;` for each, with the error, plus a valid insert that succeeds.
- [ ] **AC6**: The reveal derivation has unit tests (none solved, some, all, out of order).
  - _Verify (unit):_ The named test file passes.
- [ ] **AC7**: `puzzles:verify` fails a bad reveal position and a case with no closing paragraph.
  - _Verify (cli):_ Run it against a temporary broken copy of `content/desk.ts`; it fails with a clear message. Restore; it passes.
- [ ] **AC8**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ AC1 and AC3 against the preview with an `@e2e.test` account.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
