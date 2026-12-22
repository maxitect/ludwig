---
id: T303
title: "The engraved \"Room 12\" gets its own name, so only the 3D room is Room 12"
milestone: M9
epic: E1
depends_on: []
migrations: true
requires_human: false
preview: true
spec: ["SPEC §5.3"]
skills: ["db-trigger"]
---

# T303: Rename the engraved Room 12

## Context

Two puzzles are called Room 12. The engraving (`content/spot-difference/room-12.ts`, title "Room 12", slug `room-12`) was the trail's third step until T246 put the 3D room in its place (`content/scene-difference/room-12-3d.ts`, "Room 12 in 3D"). The engraving is now an ordinary spot-the-difference puzzle in the library, in no volume, and should no longer claim to be the hotel room. Its picture is Daniel Marot's "Interior with a Canopy Bed and a Row of Chairs" (1703): a state bedchamber with a canopied bed, chairs along the walls and a fireplace.

## Scope

**In**

- **A new title and slug for the engraving**, in the manner of the type's other titles, which name the place or the work (Pembroke College, March to Finchley). Proposed: "The State Bedchamber", slug `the-state-bedchamber`. Any wording on the puzzle that ties it to the hotel or the case goes (brief, notes, epilogue, alt text).
- **Its date.** `publishedAt` still follows the trail's step 3; give it a fixed date so it no longer moves with the air date. It should not show a New marker as a trail leftover; say what date was chosen.
- **The slug changes without losing anyone's progress.** The seed keys puzzles by type and slug: a changed slug inserts a new puzzle and removes the old one with its attempts, and a deploy fails on "removal not confirmed" if the old one has any. So:
  - a migration updates `puzzles.slug` for this row before the seed runs, so the seed finds it under the new slug and updates it in place;
  - a permanent redirect from `/puzzles/spot-difference/room-12` to the new address (there are no redirects in `next.config.ts` yet; add the mechanism here, small);
  - signed-out progress is kept in the browser under the old slug: move it on load, or accept its loss for this one puzzle and say so.
- **The 3D room becomes plain "Room 12"** if that reads better once the clash is gone (title only; the slug `room-12-3d` stays, so attempts and shared links are safe). Its title is asserted in `e2e/desk-trail.spec.ts` and `src/lib/bluesky/trail-posts.test.ts`.
- **References brought up to date:** `docs/analytics.md` still lists `/puzzles/spot-difference/room-12` as a trail step page (wrong since T246; it is `/puzzles/scene-difference/room-12-3d`); `docs/PLAN.md` and the README's M9 notes where they describe the present, not history. The scene key and the image folder `public/spot-difference/room-12/` are internal and may stay.

**Out**

- Ticket files and reports already written: they are history.
- The engraving's differences or art.

## Notes

- Check production's attempts for the old slug first (read-only, Neon `main`), so the report can say what the migration preserved.
- `preview: true` because of the migration and the redirect: verify both on the PR's preview, whose Neon branch is a copy of production.
- The migration must be safe to run on a database where the row does not exist or is already renamed (local databases seeded after the change).
- Search engines may hold the old address; the redirect keeps it working.

## Acceptance criteria

- [ ] **AC1**: The engraving is listed under its new title and address, with no wording about the hotel or the case, and a fixed publication date.
  - _Verify (browser):_ `/puzzles/spot-difference` and the puzzle's page at 1280px and 390px in both themes.
  - _Verify (code):_ `grep -rn "Room 12" content/spot-difference` has no hit.
- [ ] **AC2**: The migration renames the row in place: same puzzle id, attempts intact, and the seed then makes no removal.
  - _Verify (db):_ On a database seeded from `main` with an attempt on the old slug: run the migration and the seed; the puzzle's id is unchanged, the attempt row survives, and the seed logs no removal. Running the migration twice is a no-op.
- [ ] **AC3**: The old address redirects permanently to the new one.
  - _Verify (api):_ `curl -i` on the old path returns 308 with the new `Location`.
  - _Verify (deploy):_ The same with `vercel curl` on the preview, and Neon `run_sql` on `preview/<branch>` shows the row under the new slug with its attempts.
- [ ] **AC4**: The 3D room's title is as decided, and the trail, the Desk's file and the Bluesky post text agree with it.
  - _Verify (unit):_ `trail-posts.test.ts` passes.
  - _Verify (browser):_ `/snowed-in` step 3 and `e2e/desk-trail.spec.ts` pass.
- [ ] **AC5**: `docs/analytics.md` names the 3D room's address as the trail's step 3 page.
  - _Verify (code):_ `grep -n "room-12" docs/analytics.md` shows only the `scene-difference` path.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes; `pnpm puzzles:verify` exits 0.
