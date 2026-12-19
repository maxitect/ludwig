---
id: T287
title: "Pictogram cipher cards are blank in 3D: Chalk Marks shows only its title on the Desk, and every type's preview is proved to reach the 3D card"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3"]
skills: []
---

# T287: Pictogram cipher cards are blank in 3D

## Context

User report (2026-12-18, screenshot on the Desk, desktop): the held card for **Chalk Marks** shows its title, "Pictogram Cipher" and the difficulty cells, and nothing where the preview should be. The same puzzle's preview draws on the plain Desk and on the collection's paper cards. Other pictogram ciphers are likely the same. So the fault is in turning the server-rendered preview into the 3D card's texture, not in the preview.

How it works today, to confirm: `sheet-art.ts` waits for the puzzle's `PuzzleThumbnail` SVG to stream into the page (`previewOf`), then draws it into the card's canvas texture. Things that draw in the page but not once an SVG is serialised and drawn as an image include: `<use href="#…">` pointing at symbols or defs outside that SVG, CSS classes or custom properties the SVG relies on from the page's stylesheet, `currentColor`, web fonts, `<foreignObject>`, and external `<image>` hrefs. Find which one the pictogram preview hits; don't assume.

This is a three.js ticket: Opus implementer.

## Scope

**In**

- Find and fix why the pictogram cipher's preview does not reach the 3D card, on the Desk's piles, the held card, the easel's board and anywhere else `sheet-art.ts` draws a sheet.
- **Check every type.** A test that, for one puzzle of every type in the registry, takes its preview SVG exactly as the page renders it, runs it through the same conversion `sheet-art.ts` uses, and fails if the result is blank or differs visibly from the page's render (for example: a pixel count of ink in the art area of the rasterised image under a floor). Put it where it can run in CI: a Playwright spec (the conversion needs a real canvas), named so selection runs it when `sheet-art.ts` or any type's preview changes.
- Fix any other type the test finds blank or broken, in this ticket.

**Out**

- The look of previews themselves (no redesign).
- Speed of the conversion (T291).

## Notes

- Art review: no. The fix makes the card show what the plain view already shows.
- Read `src/components/desk/desk-scene/sheet-art.ts`, `src/puzzles/previews.ts`, `src/puzzles/pictogram-cipher/` (its preview) and T286's report (it changed the pictogram cipher's glyphs on 2026-12-18; check whether that is when it broke).
- If the fix is to make the preview SVG self-contained (inline the defs or styles it borrows from the page), do it in the conversion so every type benefits, not by special-casing pictograms.

## Acceptance criteria

- [ ] **AC1**: Chalk Marks shows its preview on its 3D card: on the Desk's pile, held, and on the easel's board on a portrait screen.
  - _Verify (browser):_ Signed in at 1440x900 and 390x844, pick up Chalk Marks; screenshots of the pile, the held card and the board show the glyphs, matching the plain view's card for the same puzzle.
- [ ] **AC2**: The cause is named in the report, with the line that was wrong and why it drew in the page but not in the texture.
  - _Verify (cli):_ The report's Notes section states it.
- [ ] **AC3**: Every type's preview survives the conversion, and a test guards it.
  - _Verify (cli):_ The new spec passes on the branch and fails on `main` (run it against `main`'s conversion and record the failure in the report).
- [ ] **AC4**: The fix holds on the PR's preview.
  - _Verify (deploy):_ Open the preview signed in with a `@e2e.test` account and pick up a pictogram cipher on the Desk; screenshot in the report.
- [ ] **AC5**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
