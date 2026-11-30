---
id: T180
title: "Trail content: step 1 (the guest register) and step 2 (the note under the door)"
milestone: M9
epic: E13
depends_on: [T178, T179]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.6", "SPEC §5.3", "PLAN §5.4"]
skills: []
---

# T180: Trail content: step 1 (the guest register) and step 2 (the note under the door)

## Context

The first two steps of The Snowed-In Case. They are also the two working puzzles in the private preview sent to the show's producers (T181), so they are on the critical path for about 4 December.

## Scope

**In**

- Two content files, with the type, slug, title, difficulty, brief and fact given in `docs/research/snowed-in-case.md`:
  - step 1, a crossword or an acrostic (the design document says which);
  - step 2, a Caesar or keyword cipher.
- Both in the `the-snowed-in-case` volume at positions 1 and 2, with `publishedAt` from `src/config/trail.ts`.
- A festive vocabulary where the type allows it, without forcing weak fill.

**Out**

- Any change to a puzzle type's schema, engine or solver. If a fact cannot be carried, stop and report; do not change the design document's fact without saying so in the report.
- The fact's wording on the landing (T185).

## Notes

- **Lead-ins on the solve page (user decision, 2026-11-30).** Each step's lead-in shows on the `/snowed-in` landing (T179) and also at the top of the step's own solve page, so a player arriving by "Next in volume" or a direct link sees it. **T180 builds it**: a small shared component that reads `LEAD_INS` in `src/config/trail.ts` by puzzle slug and renders the lead-in at the top of a trail step's solve page, only for released steps. Steps 1 and 2 use it.

- A crossword follows `docs/research/crossword-grids.md`; `puzzles:verify` fails when two crosswords share an answer of four or more letters, so run `pnpm content:audit-words` before choosing fill.
- The fact must come out of the solution: an answer in the grid, the acrostic's spelled message, or the cipher's plaintext.
- Play both puzzles through in the browser from an empty state, signed out, at 390px as well as desktop.

## Acceptance criteria

- [ ] **AC1**: Both files exist at positions 1 and 2 of the volume and verify.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0 and lists both slugs.
- [ ] **AC2**: Each solution carries its fact.
  - _Verify (code):_ the report quotes, for each puzzle, the solution field that states the fact and the fact's sentence from the design document.
- [ ] **AC3**: Both puzzles can be solved in the browser and link in order.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set in the past, solve step 1 from `/snowed-in`; the solved footer's "Next in volume" opens step 2; solve it. Screenshots of both solved states in both themes at 1280px and 390px.
- [ ] **AC4**: Neither puzzle is visible with the default anchor before its date.
  - _Verify (api):_ with no override, both solve URLs return 404 and neither appears on its type page.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
