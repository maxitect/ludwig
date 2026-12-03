---
id: T227
title: "Desk polish: the name on a nameplate, a real key in the lock, no Locked tag, and the scene fits under the header"
milestone: M12
epic: E16
depends_on: [T226]
migrations: false
requires_human: false
preview: true
spec: ["SPEC §6.3", "docs/research/three-js-set-pieces.md"]
skills: []
---

# T227: Desk polish: the name on a nameplate, a real key in the lock, no Locked tag, and the scene fits under the header

## Context

The user checked the 3D Desk in their Firefox after T226 (2026-12-03) and gave four notes, with screenshots, at 2400px wide:

1. **The "LOCKED" tag on a locked drawer is not needed.** A drawer with no key in its lock reads as locked.
2. **The key in an unlocked drawer's lock is wrong.** It looks like a flat sprite with its bow (the loop) pointing straight up out of the keyhole. In the user's words it is "completely fucked", and they doubt the implementer ever looked at it. It needs to read as a real key sitting in a lock.
3. **The Desk does not fit under the site header.** The page is laid out as a separate banner ("YOUR DESK" over the user's name, about 250px tall) followed by the scene. Together they are taller than the viewport left under the header, so on first load the lower part of the desk (the drawers and their controls) is below the fold and the user has to scroll to reach it.
4. **The name should not have its own banner.** Drop the separate banner. Set the heading over the 3D scene so it belongs to it, and make it just "Your Desk". The user's name goes on a **nameplate on the desk** in the scene.

Today the banner is `<Credit level={1} top="Your desk" bottom={desk.name} />` in `src/app/(marketing)/_components/desk.tsx`. The scene is `src/components/desk/desk-scene/` (`desk-hero.tsx`, `desk-canvas.tsx`, `desk-props.tsx`, `drawer-list.tsx`, `model.ts`). The Locked tag is drawn in `desk-canvas.tsx` (`lines: [{ text: "LOCKED", ... }]`).

## Scope

**In**

- **Remove the Locked tag** from locked drawers. A locked drawer shows its lock with no key in it. Its accessible name and the keyboard and screen-reader behaviour still say it is locked and what unlocks it (as T219 built). Only the painted tag goes.
- **Model a proper key** for unlocked drawers.
  - It is a modelled 3D key, not a flat card: a mid-century brass or nickel key with a bow, a shank and the bit hidden in the lock.
  - It sits in a lock escutcheon (a small plate or ring set into the drawer front).
  - It is oriented as a key in a drawer lock: the shank comes out of the keyhole towards the viewer, and the bow is turned to the side (vertical, or turned a quarter like a key left in a lock), never sticking straight up.
  - It catches the room's light and casts a small shadow like the other props, and has the house's ink outline.
  - Locked drawers show the same escutcheon with an empty keyhole.
- **Add a nameplate to the desk** with the user's display name.
  - It is mid-century modern: a brass or engraved plate on a small wooden or brass stand, or a plate set into the desk's front edge.
  - The name is engraved or printed in the house display face, sized and kerned to fit long names. Long names shrink or wrap within the plate and never overflow it.
  - It sits where it reads from the frontal camera without hiding a pile, the Casebook, the tray or the props. Move other props if the composition needs it.
  - It shows in both themes (Paper and Ink) and stays readable in each.
- **Remove the separate banner.** Set a "Your Desk" heading over or inside the scene's top area (house type, design tokens only), so it is part of the scene and not a strip above it. The page still has one `h1`.
- **Fit under the header.** At desktop sizes (1280x800, 1440x900, 1536x864, 1920x1080, 2560x1440), the heading plus the whole desk, including the drawers and any interactive control on the hero, is visible on first load without scrolling. Size the hero from the space under the header (`100svh` minus the real header height, measured or taken from a shared token), not from `100vh`. Check the phone drawing board too: it must not regress.
- **Fallbacks keep the name.** Where no 3D scene draws (phones on the drawing board, the shelves fallback, no JavaScript, reduced motion), the user's name still appears: in the heading ("Your Desk, <name>" or a name line under it) or on the board, whichever reads best.
- Update `docs/research/three-js-set-pieces.md` and SPEC §6.3 where they describe the Desk hero, the drawers or the banner.

**Out**

- New drawer behaviour or unlock rules (T219).
- Context-loss handling (T226).

## Notes

- **Three.js ticket: built by an Opus implementer, and reviewed by a brutal art director.** The reviewer judges the key, the escutcheon and the nameplate as a professional 3D artist would, at 1x and 2x, in both themes, in Chrome and Firefox, close up and at the frontal camera. Crude geometry, a flat sprite, a wrong orientation, a sticker-like plate or type that doesn't sit on its surface is NOT CLEAR.
- The implementer must look at their own renders, close-ups of the key and the nameplate in both themes, before handing back, and attach them to the report. The user's main complaint is that the key was shipped without anyone seeing it.
- Scene-interaction specs are `@visual` (never in CI); `pnpm ticket:gates` runs them when scene paths change. A layout check that needs no WebGL (the hero's height against the viewport under the header, the heading) can run in CI.
- The name is user-supplied text: render it as text into the plate's texture (as the sheets do), never as HTML injected into the canvas.

## Acceptance criteria

- [ ] **AC1**: Locked drawers show an empty lock and no "LOCKED" tag, and remain announced as locked to assistive technology.
  - _Verify (browser):_ Screenshot a locked drawer close up in both themes; the accessibility tree still names it locked with its unlock hint.
- [ ] **AC2**: An unlocked drawer shows a modelled key in an escutcheon, shank towards the viewer and bow turned sideways, lit, shadowed and outlined like the other props.
  - _Verify (browser):_ Close-up renders at 2x in Paper and Ink, Chrome and Firefox, attached to the report; the reviewer's art verdict is recorded.
- [ ] **AC3**: The desk carries a mid-century nameplate with the user's display name, readable from the frontal camera in both themes, and a 40-character name fits on the plate.
  - _Verify (browser):_ Renders with a short name and a 40-character name, both themes, attached to the report.
- [ ] **AC4**: The separate banner is gone. "Your Desk" sits over the scene as the page's only `h1`.
  - _Verify (browser):_ Screenshot plus a DOM check of the `h1` count and text.
- [ ] **AC5**: On first load at 1280x800, 1440x900, 1536x864, 1920x1080 and 2560x1440, the heading and the whole desk, drawers included, are inside the viewport under the header with no scroll.
  - _Verify (browser):_ A spec asserts the hero's bottom is at most the viewport height and its top is at the header's bottom, at each size; screenshots attached.
- [ ] **AC6**: Without the 3D scene (phone board, shelves fallback, no JavaScript), the user's name still shows on the page.
  - _Verify (browser):_ The phone width, the forced shelves fallback and JavaScript off each show the name.
- [ ] **AC7**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ The preview's Desk at 1440x900 in Chrome and Firefox matches AC1 to AC5.
- [ ] **AC8**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
