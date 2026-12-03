---
id: T222
title: "Desk fixes: Firefox, smaller held sheets, walnut on Ink, scene specs out of CI, and \"Another <type> puzzle\""
milestone: M12
epic: E16
depends_on: [T215]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §6.3"]
skills: []
---

# T222: Desk fixes: the 3D Desk in Firefox, smaller held sheets, scene specs out of CI, and "Another <type> puzzle"

## Context

User feedback after T215 shipped (2026-12-03). The 3D Desk works and "looks great" in Chrome, but in Firefox the Desk shows only the shelves. The sheet held up when a pile is picked up is too big on a desktop screen and gets cut off. The scene-interaction specs (`desk-scene.spec.ts` pointer test, and T218's `desk-board.spec.ts` touch test) failed CI on three PRs and on `main` in one morning. They are visual tests, and visual tests don't run in CI (T198). The solved footer's "Another <type>" label reads badly for some types ("Another gears", "Another caesar").

## Scope

**In**

- **Firefox.** Find why the Desk's 3D hero doesn't show in Firefox (desktop, current release, default settings): the `scene` CSS variant (`(scripting: enabled)`, `prefers-reduced-motion`, `:has([data-desk-failed])`), WebGL context creation, a texture or font load rejecting (T215's font fix used `document.fonts.load`; Firefox's FontFaceSet behaves differently), or the lazy chunk. Fix the cause. Firefox must then show the same scene as Chrome; where WebGL genuinely isn't available it falls back to the shelves as now.
- **Held sheets.** Make the held (picked-up) sheet smaller on desktop so it fits the frame with margin at 1280x800, 1440x900 and 1024x768, and stays legible. The desk's legs being cut off a little at 1280x800 is accepted; leave the framing.
- **Specs out of CI.** Tag the scene-interaction specs `@visual` so they run only locally (`pnpm test:e2e:visual`) and in `ticket:gates` when a branch touches what they guard, like T198's tier. This covers the pile pointer, keyboard and touch tests, the Casebook/tray/pad test, and any spec that waits on `data-anchors`, `data-desk-scene="webgl"` or the board's canvas. Keep in CI only functional checks that don't need the scene to draw: the shelves fallback with reduced motion or no WebGL, three.js not in the initial scripts, links reaching the right pages. Apply the same split to `desk-board.spec.ts` if T218 has merged (or leave a note for T218's reviewer, who will apply it there). Run Playwright under Firefox locally for the Firefox check, but add no Firefox project to CI.
- **Walnut in both themes.** The user prefers the walnut desk: use walnut on Ink as well as Paper, retire the birch texture (`public/textures/wood/birch.jpg`) and its Ink branch, and tune Ink's lighting and ramp so walnut reads well on the dark room. Update `.claude/rules/design-system.md` and the research note where they say birch on Ink. (T217 tried walnut on Ink and dropped it; the user overrides that, 2026-12-03.)
- **Label.** The solved footer's link reads "Another <type> puzzle" (from the type key as now: "Another gears puzzle", "Another word search puzzle", "Another crossword puzzle"), and "Another puzzle" for the any-kind route. Update the e2e and unit expectations and SPEC §4.5.

**Out**

- Back-button return to where a puzzle was launched (T223).
- The cache expiry for new dailies (T223).

## Notes

- Three.js work: built by an Opus implementer, reviewed with the brutal art-director brief (memories `brutal-art-review-for-3d`, `three-js-specs-not-in-ci`).
- T215's lessons: CSS picks hero or shelves from first paint; an error boundary returns the shelves on a texture or sheet-art failure; load only each font family's own face.

## Acceptance criteria

- [ ] **AC1**: The report names the Firefox cause with evidence (console output, the failing call or the CSS condition that doesn't match).
  - _Verify (browser):_ Playwright Firefox, signed in, on `/` at 1280x800 before and after the fix.
- [ ] **AC2**: In Firefox the Desk shows the 3D scene, and a pile can be picked up, sifted and opened, in both themes.
  - _Verify (browser):_ screenshots in Firefox and Chrome side by side at 1280x800 and 1440x900.
- [ ] **AC3**: The held sheet fits inside the hero with margin at 1280x800, 1440x900 and 1024x768, in both themes.
  - _Verify (browser):_ screenshots and the held sheet's bounding box against the hero's.
- [ ] **AC4**: No spec that needs the 3D scene to draw runs in CI.
  - _Verify (cli):_ `scripts/ci-changes.mts` with a Desk change lists no `@visual` spec, and `pnpm test:e2e:visual` runs the scene specs locally and passes.
- [ ] **AC5**: The solved footer reads "Another gears puzzle" on a gears solve and "Another puzzle" through `/play`.
  - _Verify (browser):_ e2e.
- [ ] **AC6**: The behaviour holds on the PR's preview, in Firefox.
  - _Verify (deploy):_ share link opened in Playwright Firefox; screenshot in the report.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
