---
id: T283
title: "The plain Desk's drawers look like drawers: a drawn chest you can see, open and find things in, not a list of text links (art review)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3"]
skills: []
---

# T283: The plain Desk's drawers look like drawers

## Context

The plain view of the Desk (T271) is mostly fine. Its drawers are not (user, 2026-12-18): "absolutely zero rizz and barely noticeable". They are `DrawerShelfList` in `src/components/desk/desk-scene/drawer-list.tsx`: two columns of small text buttons, "Top left drawer, locked", that open to an indented list. In the 3D scene the drawers are the Desk's secret: locked ones, a key, hidden puzzles, case files, the note under the pad. In the plain view the same finds are a footnote most players will never notice.

Read SPEC §3 (the Desk) and §6.3, `docs/tickets/done/T219-*.md` (what the drawers hold and how they unlock), `src/components/desk/desk-scene/drawer-list.tsx`, `model.ts`, `src/app/(marketing)/_components/desk.tsx` and `docs/tickets/ART-REVIEW.md` first.

## Scope

**In**

- **A drawn set of drawers in 2D**, in the site's flat ink-and-paper style (SVG or plain elements, tokens only, square corners): a chest front with one drawer front per place, laid out as the desk's own drawers are (left bank and right bank), each with its pull, its label plate, and on a locked drawer a visible lock. The calendar pad and what lies under it get the same treatment beside the chest. It sits in its own section of the plain Desk with a heading, at a size nobody can miss.
- **States you can read at a glance:**
  - locked: lock shown, the drawer front plainly shut, the unlock message visible on press or focus (it is already sent by the server);
  - shut and openable: a count of what is inside if the data already has it, or a plain "open" affordance;
  - open: the drawer front drawn pulled out, and its contents shown as things, not as a bullet list: puzzle sheets as the site's paper cards (title, type, solved mark), case files as folders with open or closed on the tab;
  - newly unlocked since the last visit, if the model can tell: marked once.
- **Opening is quick and felt:** a short slide (CSS transition, under 200 ms, none with reduced motion). One drawer open at a time, as now.
- **It is still the accessible list underneath.** The same buttons, `aria-expanded`, focus order, keyboard use and case-file dialog as `DrawerList` today. `DrawerList` also serves the 3D hero's hidden controls: keep that working, sharing the reducer and the data, not necessarily the markup.
- **Phones:** the chest stacks or scales so each drawer front is at least 44 px tall and its label readable at 390 and 360 px.
- **Look at it.** The implementer screenshots every state (all shut, a locked drawer pressed, a drawer with sheets open, one with a case file open, the pad) in both themes at 1280 and 390, and judges them before review. The reviewer runs `docs/tickets/ART-REVIEW.md`: if the drawers still read as a list with borders, NOT CLEAR.
- SPEC §3 and §6.3: the plain Desk's drawers described.

**Out**

- The 3D desk and plan chest.
- What the drawers hold or how they unlock (T219).
- The rest of the plain Desk's shelves.

## Notes

- The reference is the 3D desk itself (`.private/desk-reference.png` in the main checkout, and the scene): mid-century walnut, nickel pulls. The 2D drawing is that desk's front in the flat style of the landing's rooms, not a photo and not a gradient.
- Nothing new is sent to the client: a locked drawer still gets only its message.
- `preview: true` so the user can judge it on the preview.

## Acceptance criteria

- [ ] **AC1**: With the plain setting on, the Desk shows a drawn chest with every drawer the 3D desk has, each in its right state.
  - _Verify (browser):_ screenshots of the section in both themes at 1280 and 390 for a seeded account with at least one locked drawer, one with hidden puzzles and one with a case file; the drawer count equals `drawers.length` from the Desk's data.
- [ ] **AC2**: Pressing a drawer opens it with its contents shown as cards and folders, and pressing a locked one shows its message and nothing else.
  - _Verify (browser):_ a Playwright test opens each drawer by click and by keyboard, asserts `aria-expanded`, the contents' links, and that a locked drawer's contents are absent from the DOM and the RSC payload.
- [ ] **AC3**: Every drawer front is at least 44 px tall and nothing overflows at 390 and 360 px.
  - _Verify (browser):_ box measurements in the spec at both widths; `document.scrollingElement.scrollWidth` equals the viewport width.
- [ ] **AC4**: The 3D hero's hidden drawer controls and the case-file dialog work as before.
  - _Verify (cli):_ `e2e/desk-drawers.spec.ts` passes (CI tier, and `@visual` locally).
- [ ] **AC5**: Art review is CLEAR.
  - _Verify (browser):_ the reviewer's `ART-REVIEW.md` verdict on fresh screenshots of every state, with each finding and its fix.
- [ ] **AC6**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ a share link to the preview's Desk with the plain setting on, for the user.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
