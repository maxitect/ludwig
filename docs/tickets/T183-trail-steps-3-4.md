---
id: T183
title: "Trail content: step 3 (the room, spot the difference) and step 4 (the mechanism, gear train)"
milestone: M9
epic: E13
depends_on: [T178, T179, T187]
migrations: false
requires_human: false
preview: false
spec: ["SPEC §4.6", "SPEC §5.2.5", "SPEC §5.3", "SPEC §7.4.4 (spot-difference)", "PLAN §5.4"]
skills: []
---

# T183: Trail content: step 3 (the room, spot the difference) and step 4 (the mechanism, gear train)

## Context

Steps 3 and 4 of The Snowed-In Case. Step 3 uses the Room 12 engraving that T187 chose, prepared and registered for the teaser.

## Scope

**In**

- **Step 3, spot the difference.**
  - Author the altered copy of T187's scene and the differences. If T187 shipped without an engraving, choose one here by T187's rules (source URL, institution, artist, date, public-domain statement; prepared with `scripts/dev/prepare-scene.ts` and registered in `src/puzzles/spot-difference/scenes.ts`) and put it on the teaser too.
  - The differences named in the design document carry the step's fact (the snow on the sill and the fire). The others are ordinary.
- **Step 4, classic gear train,** with the grid, driver, target and direction the design document's mechanism calls for.
- Both in the `the-snowed-in-case` volume at positions 3 and 4, with `publishedAt` from `src/config/trail.ts`.

**Out**

- Schema, engine or solver changes to either type.
- New artwork drawn or generated from scratch. The scene is an existing engraving, edited.

## Notes

- **Lead-ins on the solve page (user decision, 2026-11-30).** Each step's lead-in shows on the `/snowed-in` landing (T179) and also at the top of the step's own solve page, so a player arriving by "Next in volume" or a direct link sees it. Reuse T180's lead-in component for steps 3 and 4; step 4's lead-in is where the player learns which wheel is the clock's.

- Read the six existing scenes' entries and their content files first, and match their line weight and size so the new one sits with them on the shelf.
- Rights: public domain by age and by the holding institution's own statement, both. An image that is only "free to use with attribution" under a licence is not acceptable. If nothing suitable is found, report that with the candidates considered; do not lower the bar.
- An engraved scene is a printed page and stays paper in the Ink theme (SPEC §6.3).
- The fact-bearing differences must be findable at 390px. Check the stacked mobile layout.
- The gear train's fact comes from its solution (which cog, which direction, how many turns), as the design document says.

## Acceptance criteria

- [ ] **AC1**: Both files exist at positions 3 and 4 of the volume and verify.
  - _Verify (cli):_ `pnpm puzzles:verify` exits 0 and lists both slugs.
- [ ] **AC2**: The scene's rights are documented.
  - _Verify (code):_ the registry entry carries the credit and `sourceUrl`, and the report points to T187's rights record (or gives its own if the scene was chosen here).
- [ ] **AC3**: Each solution carries its fact.
  - _Verify (code):_ the report names the fact-bearing differences (by index) and the gear-train solution field that state the facts.
- [ ] **AC4**: Both puzzles can be solved in the browser.
  - _Verify (browser):_ with `TRAIL_AIR_DATE` set in the past, solve both. Screenshots of each, unsolved and solved, in both themes at 1280px and 390px, with the fact-bearing differences visible in the 390px shot.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
