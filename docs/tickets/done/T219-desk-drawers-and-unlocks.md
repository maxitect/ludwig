---
id: T219
title: "Desk drawers: case files, hidden puzzles and locked drawers that open with progress"
milestone: M12
epic: E16
depends_on: [T215]
migrations: true
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §4", "SPEC §7.3", "SPEC §7.4", "docs/research/three-js-set-pieces.md"]
skills: ["db-trigger", "zod4"]
---

# T219: Desk drawers and unlocks

## Context

User request (2026-12-02): the desk's drawers hold things worth finding: case files with the puzzles that cracked them, easter eggs, and puzzles you can only reach by finding them tucked away, or that unlock once you have solved certain puzzles or built up enough experience. Both kinds are wanted: some locked drawers are visible (a keyhole), some puzzles are invisible until found. This comes after the desktop desk (T215) is built. It is desktop and tablet only; phones get no extras (T218).

## Scope

**In**

- **Drawers open.** In T215's scene, lowering the camera's pitch (the one allowed camera move, T217) brings the drawer fronts into view; pressing a drawer slides it out and shows its contents from above. Every drawer and every object in it is also a real link or button in the hero's link lists.
- **Hidden puzzles.** A content file can mark a puzzle as hidden: it is published but never listed (Collection, type pages, search, sitemap, quick play, weekly, recommendations), and is reachable from the desk where it is tucked away (a drawer, under the blotter, inside the casebook). Once a player has opened it, it counts in their Casebook like any other puzzle.
- **Locked drawers.** The top drawer of each pedestal has a keyhole and is locked until a condition is met: a number of solves, a set of named puzzles solved, a type completed, or a key found elsewhere on the desk. A locked drawer is visibly locked and says what opens it, or gives a hint, as the content decides. Its contents are hidden puzzles and case files.
- **Unlock state is derived, never stored** (CLAUDE.md, the database is strict 3NF): conditions are content, evaluated at read time against the player's attempts. Signed-out players' progress (T020) counts too, evaluated on the client from local progress, and merges on sign-up.
- **Case files.** A drawer item that opens a short original case: a police report and the puzzles that cracked it, each a hidden puzzle. Original cases in the show's spirit, as the Snowed-In trail was; do not reproduce the show's own scripts or case material.
- **Schema and content:** the content meta and tables to place a hidden puzzle on the desk and to define a drawer's lock condition; migration; verify rules (a hidden puzzle must have a desk location; a lock condition must name existing puzzles or types).
- **Leak rules:** hidden puzzles never appear in any listing or cached render, and a locked drawer's contents are not sent to a client that hasn't met its condition (server-checked, like solutions).
- **Content for launch:** at least one locked drawer with a case file of two or three puzzles, and at least two hidden puzzles tucked in visible places.
- Docs: SPEC sections for hidden puzzles, locked drawers and the desk; `.claude/rules/` if a new rule emerges.

**Out**

- Phones (T218 has no extras; a phone route to the bonuses is a later ticket).
- Achievements, badges or XP displays beyond what a lock condition needs.

## Notes

- **Implementer model: Opus**; **review: brutal art-director review** (memory `brutal-art-review-for-3d`) for the drawers and their contents, as well as the normal code and security review.
- Mix of visible and invisible (user, 2026-12-02): some locks are seen and explained, some puzzles are only found by looking.
- This ticket is big; the implementer may propose a split (engine and schema, then content) in its report before building.

## Acceptance criteria

- [ ] **AC1**: A drawer opens by pointer and by keyboard, and shows its contents.
  - _Verify (browser):_ at 1280px in both themes, the camera lowers to the drawers, a drawer slides out, an item is opened; screenshots.
- [ ] **AC2**: A hidden puzzle is listed nowhere and reachable from the desk.
  - _Verify (browser + cli):_ it is absent from `/puzzles`, its type page, the sitemap, `/play` picks and `/this-week`; opening it from the desk loads its solve page.
- [ ] **AC3**: A locked drawer opens only once its condition is met, signed in and signed out.
  - _Verify (browser):_ a fresh account sees the drawer locked and its hint; after meeting the condition it opens; the locked contents are not in the HTML or RSC payload before that (network check).
- [ ] **AC4**: Unlock state is derived; no new table stores it.
  - _Verify (db):_ the migration adds content tables only; an integrity test proves the derivation.
- [ ] **AC5**: `puzzles:verify` checks hidden placement and lock conditions.
  - _Verify (cli):_ a content file with a hidden puzzle and no location, or a lock naming a missing puzzle, fails verify.
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ share link with an `@e2e.test` account; screenshots.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`.
