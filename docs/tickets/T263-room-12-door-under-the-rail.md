---
id: T263
title: "Room 12 in 3D: the door and its frame sit just under the wall's walnut band"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3"]
skills: []
---

# T263: Room 12 in 3D: the door and its frame sit just under the wall's walnut band

**Art review: yes** (docs/tickets/ART-REVIEW.md). **Merge before 22 December**, when Room 12 in 3D opens as step 3 of the trail. Three.js ticket: Opus implementer.

## Context

User feedback on the T260 preview (2026-12-11): the door and the wall's wooden moulding clash. The user's words: "make sure the door sits just underneath it". Otherwise the room is "very good".

In `src/puzzles/scene-difference/scenes/room-12/model.ts`, the walnut band round the walls runs from `BAND.low` 1980 to `BAND.high` 2060 mm. The door opening is `DOOR.top` 2030, and the frame's head runs from `top` to `top + 70` (2100). The frame's jambs and head and the band therefore overlap, and the head pokes above the band. Seen from the room, the band runs straight into the frame.

## Scope

**In**

- **Move the door under the band.** The top of the door frame's head (`top + 70`) sits just under `BAND.low`, with a hairline gap of no more than 10 mm or flush. Nothing of the frame may cross or stand proud of the band.
  - Lower `DOOR.top` to fit. That is about 1900 to 1910 mm, an ordinary hotel-room door. Don't raise the band: it lines up with the window head and the trim on every wall.
  - Move everything tied to `DOOR.top` with it: the wall above the opening (`wall([LEFT.outer, DOOR.top, …])`), the leaf, the number plate and its ink, and the handle if it is placed by height.
- **Check the whole left wall from the opening pose and after a fly.** The band should read as one unbroken line over the door, with the frame's head just under it, in both panes and both themes.
- **Keep every difference correct.**
  - If any difference, its hit box or its evidence note refers to the door, the number plate or that wall, move it with the door.
  - `pnpm puzzles:verify` must pass: uniqueness, and that the scene hash matches the stills.
- **Regenerate every image drawn from the scene:**
  - `pnpm scenes:render`, the stills `puzzles:verify` checks against the scene hash;
  - `public/scene-difference/room-12/exhibit-a.webp`, from the opening Paper render (T259);
  - the `/snowed-in` share card, `src/app/(app)/snowed-in/opengraph-image.png`, through `scripts/dev/make-og.ts`.

  Check that each one still frames as before.
- **Budget:** stay within T257's 79,310 triangles and 185 draw calls, with a fly median of 16.7 ms.

**Out**

- Any other change to the room's art or layout (T245, T257, T260). T245's thin red wireframe boxes round found differences are a known weak point, but not this ticket.

## Notes

- Seen from the room, +z is to the left. The door sits in the left wall at `z1` 900 to `z2` 1800.
- The band blocks are in the side-wall trim (`model.ts` around lines 248 to 266). The window's head uses `BAND.low` too, so the window already sits under the band, and the door should match it.
- **Release Room 12 locally:** seed and build with `TRAIL_AIR_DATE=2026-12-01 VERCEL_ENV=preview` in the shell, then `pnpm start`. Reseed without it before the gates.
- **On the PR preview:** release it with Neon `run_sql` on the PR's own branch, always passing `branch_id`. Set `room-12-3d`'s `published_at` to a past date, then back to `2026-12-22T00:00:00Z`. Never set `TRAIL_AIR_DATE` on a preview or call `/api/cron/*` there.
- The trail's long-lived `trail-preview` branch also carries Room 12 released, if a share link is wanted. Refresh it by merging main with a `[preview]` commit.
- Scene-interaction specs are `@visual` and never run in CI.
- **Screenshots** go in `.verification/T263/`: the opening pose and a close view of the door, before and after, Paper and Ink, at 1440×900 and 390×844.

## Acceptance criteria

- [ ] **AC1**: The door frame's head sits just under the walnut band, and nothing of the frame crosses or stands above it.
  - _Verify (unit):_ a test on the built scene asserts the frame's highest y is at most `BAND.low` and at least `BAND.low − 10`, and that no door piece's box overlaps a band piece.
- [ ] **AC2**: From the opening pose and close to the door, the band reads as one unbroken line over the door, in both themes.
  - _Verify (browser):_ before and after stills in `.verification/T263/`, at 1440×900 and 390×844, Paper and Ink.
- [ ] **AC3**: Every difference still plays, and the puzzle still verifies.
  - _Verify (cli + browser):_ `pnpm puzzles:verify` passes, and the `@visual` `scene-difference-live` spec solves the room on a released build.
- [ ] **AC4**: The stills, Exhibit A and the `/snowed-in` share card show the new door.
  - _Verify (cli):_ the regenerated files are in the diff, and `puzzles:verify`'s hash check passes.
- [ ] **AC5** (art review): the door reads as hung under the band, like a real hotel door.
  - _Verify (browser):_ the reviewer judges the AC2 stills at 2× and the live room.
- [ ] **AC6**: The PR's preview, with Room 12 released, shows the fix, and the release date is set back afterwards.
  - _Verify (deploy):_ `run_sql` evidence of the release and its reset, and a still from the preview.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
