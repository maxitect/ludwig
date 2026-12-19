---
id: T289
title: "The view switch sits beside the title, in the same place in both views, and the titles are left-aligned in both"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §3", "SPEC §6.3"]
skills: []
---

# T289: The view switch sits beside the title

## Context

User request (2026-12-18): on the Desk and the Casebook, the "3D view" button in the plain view sits below the page title. It should sit on the same line as the title, at the right, with the space between them. In the 3D view, "Plain view" should sit in the matching place, so switching views does not move the button the player just pressed. The titles should be left-aligned in both views; in 3D some are centred today.

`ViewSwitch` is `src/components/desk/view-switch.tsx` (T271). It already moves focus to whichever switch is visible after a swap.

## Scope

**In**

- On the Desk (desk and easel layouts) and the Casebook, plain and 3D: the page title left-aligned, and the view switch on the title's line at its right edge, vertically centred on the title's cap height.
- The switch's box is in the same place on screen in both views at a given viewport, within 4px, so the pointer that pressed it is still over the other view's switch.
- Where the title and switch cannot share a line (narrow phones, long names), the switch stays at the top right and the title wraps beside it; it never drops under the title.
- In 3D the title is real text over the scene (T230's rule), so the switch joins it there. Nothing the scene draws (the nameplate, the easel's buttons, the Casebook's controls) is covered by it; check the corners the switch moves into.

**Out**

- What the switch does (T290 adds the warning when choosing 3D on a weak device).
- Other headings on the site.

## Notes

- Art review: yes. Judge it at every size the Desk and the Casebook already support, both views, both themes.
- Read T230, T231, T271 and T282's reports and the `scene:` variants in `src/app/globals.css` first.

## Acceptance criteria

- [ ] **AC1**: In both views of the Desk and the Casebook, the title is left-aligned and the switch is on its line at the right.
  - _Verify (browser):_ Screenshots at 1440x900, 1024x768, 390x844 and 844x390, Paper and Ink, both views, desk and easel layouts and the Casebook.
- [ ] **AC2**: The switch does not move between views.
  - _Verify (browser):_ A spec records the switch's box, presses it, and asserts the other view's switch box is within 4px, at 1440x900 and 390x844, on `/` and `/casebook`.
- [ ] **AC3**: The switch covers nothing the scene draws or the plain page shows.
  - _Verify (browser):_ A check that its box overlaps no hero button and no anchor in `data-anchors`, at each size in AC1.
- [ ] **AC4**: Gates and the PLAN §5.3 definition of done pass, with the visual specs the branch's guards select in the Gates line.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
