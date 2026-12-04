---
id: T242
title: "The /snowed-in page becomes a Christmas case file you open and rummage through"
milestone: M9
epic: E13
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §5.3", "SPEC §6", "docs/research/snowed-in-case.md"]
skills: []
---

# T242: The Snowed-In Case file page

## Context

User request (2026-12-04): `/snowed-in` is a plain column of text, a large dark engraving, a table and six boxes. It should be an object you want to open: a Christmas case file, as tangible as the case file found in a Desk drawer.

## Scope

**In**

- **Closed file first.** A manila case file filling the first screen: HOLLIN MOOR HOTEL · ROOM 12, THE SNOWED-IN CASE, tied with red cord, holly, and a gift tag cut from crossword paper. Pressing it unties the cord and opens the file. The premise reads inside it.
- **Exhibit A.** The Room 12 engraving as a small photograph held with a paper clip, which can be picked up and seen large. Its credit stays.
- **The suspects.** Index cards pinned in the file with their ledger lines; pressing one picks it up.
- **The steps.** Seven sealed envelopes, each dated with its release day (20 to 26 December), carrying the four states of today's list. An opened, solved envelope has a red tick. Unreleased envelopes carry no title, id or link, as today.
- **The facts.** A typed report that fills in as steps are solved, ending with the closing text and a CLOSED stamp.
- **Teaser state and reminder form** live in the same file.
- **One cover.** The cover is drawn from parts T239 can reuse for the file on the Desk.
- Built in HTML, CSS and `motion`, with the design tokens. No three.js. Works signed out and on phones.
- SPEC §5.3 updated.

**Out**

- The file on the Desk (T239). Modelling Room 12 in 3D (T236).
- Any change to the trail's puzzles, dates, release rules or what data reaches the client.

## Notes

- **Art review: yes** (`docs/tickets/ART-REVIEW.md`). Opus implementer.
- A PR's own preview does not release the trail. To check on a released deployment, merge the ticket branch into `trail-preview` as `docs/research/snowed-in-case.md` describes (commit message containing `[preview]`). Its protection is passed with the automation bypass header. Change no Vercel setting.
- Everything in SPEC §5.3 about secrecy, caching, the soft lock, signed-out progress and layout shift still holds.
- Reduced motion and no JavaScript: the file is already open and everything in it is readable and reachable. Opening it must never stand between a keyboard or screen reader user and the steps.
- A returning player should not have to untie the cord again in the same sitting.
- Existing hooks used by `e2e/trail*.spec.ts` and `accusation-trail-*.spec.ts` (`data-state`, `data-fact`, test ids) keep working or the specs change with them.
- Read: `src/components/trail/`, the Desk's case report dialog and `src/components/three/tied.tsx` for the house's cord, `.claude/rules/design-system.md`.

## Acceptance criteria

- [ ] **AC1**: The file shows closed, opens on press, and holds the premise, Exhibit A, the suspects, the seven envelopes, the report and the form, in teaser, part solved and closed states.
  - _Verify (browser):_ screenshots at 1440x900, 1024x768 and 390x844, Paper and Ink, per state (`TRAIL_AIR_DATE` and the playthrough fixtures).
- [ ] **AC2**: Everything works by keyboard, with reduced motion and without JavaScript.
  - _Verify (browser):_ axe has no serious or critical finding open and closed; a keyboard run reaches step 1; a no-JavaScript load shows the contents.
- [ ] **AC3**: Nothing more reaches the client than before.
  - _Verify (code):_ grep of the signed-out HTML and RSC payload for unreleased titles, facts and the closing text returns nothing.
- [ ] **AC4**: The page still prerenders, with load CLS under 0.01 and no hydration errors.
  - _Verify (cli + browser):_ the build route table and a `PerformanceObserver` probe.
- [ ] **AC5**: The art review is recorded as CLEAR.
  - _Verify (code):_ the verdict and screenshots in the report.
- [ ] **AC6**: It holds on the PR's preview.
  - _Verify (deploy):_ screenshots of a released preview, and the trail played through.
- [ ] **AC7**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
