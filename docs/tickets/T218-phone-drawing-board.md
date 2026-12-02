---
id: T218
title: "The Desk on phones: a drawing board of puzzle slide cards"
milestone: M12
epic: E16
depends_on: [T215, T217]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T218: The Desk on phones: a drawing board

## Context

The desk scene (T215) needs a wide screen. On phones the user wants something of its own (2026-12-02): a drawing board on an easel, like the one Ludwig draws his crosswords on in episode 1, with the player's puzzles as slide cards on it that can be picked up and browsed. T217 settles its composition; this ticket builds it.

## Scope

**In**

- Under `sm`, the Desk hero is the drawing board scene: the same piles as T215 (Continue, Today, This week, Recommended), shown as rows or groups of slide cards on the board, each card carrying T213's card content (preview, title, type, difficulty, solved tick).
- Tap a card to take it off the board and hold it full width; swipe sideways to browse the rest of its group; tap the held card to open the puzzle; a visible "Put back" control (and the system back gesture) returns it.
- Real links, as in T215: one labelled list per group of ordinary `<Link>`s, the canvas as their presentation; focusing a link brings its card forward.
- The same fallbacks as T215 (reduced motion, no WebGL, no JavaScript show the shelves as cards). Under `sm` the desk chunk is never requested, only the board's.
- No drawers, no extras and no hidden puzzles on phones (user, 2026-12-02). A phone route to T219's bonuses is a later ticket.
- Docs: SPEC §3 (the Desk on phones), the research note's "Shipped piece" section.
- Tests: an e2e spec at 390px for take, browse, open and put back, by touch and by keyboard; the fallback cases.

**Out**

- The desk scene (T215), drawers and unlocks (T219).

## Notes

- **Implementer model: Opus**; **review: brutal art-director review** (memory `brutal-art-review-for-3d`), as T217.
- Build to T217's recommendation in `docs/research/three-js-set-pieces.md` ("Desk and drawing board (T217)"); T217 adds its numbers here.
- Tap targets at least 44px; the held card's title and preview must be readable at 390 x 844.
- Visual sign-off is the agent's own, then the user reviews the preview.

## Acceptance criteria

- [ ] **AC1**: At 390 x 844 the Desk shows the drawing board with each group's cards.
  - _Verify (browser):_ signed in with puzzles in progress, screenshots in Paper and Ink.
- [ ] **AC2**: A card can be taken, browsed, opened and put back by touch and by keyboard.
  - _Verify (browser):_ touch emulation and keyboard runs of the new e2e spec pass; screenshots of a held card.
- [ ] **AC3**: Fallbacks show the shelves, and the desk chunk is never requested under `sm`.
  - _Verify (browser):_ network log checks as T215 AC4.
- [ ] **AC4**: No layout shift and no slower Desk on phones.
  - _Verify (cli):_ `pnpm perf:lighthouse` on the signed-in Desk at mobile settings within noise of `main`; `e2e/footer-layout-shift.spec.ts` passes.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ share link to the preview's `/desk` on a phone viewport with an `@e2e.test` account; screenshots.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
