---
id: T225
title: Puzzle previews drawn on the Desk's sheets embed their fonts
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3"]
skills: []
---

# T225: Puzzle previews drawn on the Desk's sheets embed their fonts

## Context

T222's implementer and reviewer found that the puzzle previews rasterised onto the 3D Desk's sheets and the phone board's cards never get their font. `fontFaceCss` in `src/components/desk/desk-scene/rasterise.ts` (or wherever it lives on `main`) looks for the unicode-range `U+0000-00FF`, but Chrome and Firefox both report it as `U+0-FF`. So no `@font-face` is embedded in the SVG, and preview text draws in a fallback face in every browser.

## Scope

**In**

- Match the font face by what the browser actually reports (parse the range rather than compare strings), embed the right faces, and confirm in Chrome and Firefox that preview text on a sheet draws in the house fonts.
- Keep T215's rule: load only each family's own face (a `document.fonts.load` on the whole family list rejects on machines without Arial).
- A unit test for the range matching.

**Out**

- Changing the preview art itself.

## Acceptance criteria

- [ ] **AC1**: Text on a held sheet draws in the house font in Chrome and Firefox, both themes.
  - _Verify (browser):_ before and after crops at 2x, in `.verification/T225/`.
- [ ] **AC2**: The range matching has a unit test covering `U+0-FF`, `U+0000-00FF` and a multi-range value.
  - _Verify (cli):_ test output.
- [ ] **AC3**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
