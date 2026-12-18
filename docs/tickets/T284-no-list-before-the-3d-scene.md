---
id: T284
title: "No list before the scene: the Desk and the Casebook never show their 2D fallback for seconds while the 3D loads, and the 3D arrives sooner (three.js)"
milestone: M12
epic: E16
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §3", "SPEC §6.3", "SPEC §7.1"]
skills: []
---

# T284: No list before the scene

## Context

User report (2026-12-18): on the Desk and on the Casebook, for a good three to five seconds before the 3D scene draws, the page shows a list of things (the Desk's shelves and drawers) or a grid of things (the Casebook's pages). Then it is replaced by the scene. It is very noticeable, and it is the first thing a signed-in player sees on every visit.

How it loads today, to confirm by measurement: the hero's client component waits until it is displayed, then 250 ms more, tests WebGL 2, and only then fetches the scene's chunk (`useLazyScene` in `src/components/desk/desk-scene/lazy-scene.tsx`). The chunk holds three.js, which is kept out of the service worker's precache (SPEC §7.1.1). Then come textures, sheet art, fonts for the canvas and shader compiles before the first frame. All that time the server-rendered 2D content, meant as the fallback for no WebGL, reduced motion and the plain view, is what is on screen.

This is a three.js ticket: Opus implementer, and the look of the loading state gets the art review.

Read SPEC §3, §6.3 and §7.1.1, `lazy-scene.tsx`, `desk-hero.tsx`, `board-hero.tsx`, `desk-canvas.tsx`, `src/components/casebook/book-stage.tsx` and `stage-frame.tsx`, the `scene:` and `book:` variants in `src/app/globals.css`, `src/utils/precache.ts`, and the reports of T215, T222, T249 and T250 first.

## Scope

**In**

- **Measure first.** A script (`scripts/dev/`) that loads `/` signed in and `/casebook`, cold and warm cache, on the desktop project and on the throttled phone (`mobile-perf`, hardware GPU), captures a screenshot every 100 ms from navigation start, and prints: time to first paint, time the 2D fallback is visible, time to the scene's first frame (`data-desk-scene="webgl"` / `data-board-scene`, `data-book-painted`), and where the time goes (delay, chunk, textures, compile). The frames before the fix go in the report: this is the proof of what the user saw.
- **Never show the fallback as a loading state.** While a scene is expected (WebGL 2 present, no reduced motion, plain view off, scene not failed), the hero's area shows a deliberate holding state and the 2D list or grid is not displayed. The 2D content appears only when the scene will not: the cases it was built for, or a failure or a time limit (decide it; about 8 s) after which the page falls back and records why in `data-desk-failed`.
  - The holding state must hold the hero's exact box (no layout shift when the scene arrives, CLS unchanged) and look intended in both themes: a still of the scene (a small pre-rendered poster of the empty desk and of the closed or open book, per theme and per shape, portrait and landscape), or a drawn placeholder in the site's style. A poster that the scene fades into is preferred. A spinner on blank paper is not acceptable.
  - Without JavaScript the 2D content shows, as now.
  - The 2D content stays in the DOM for assistive technology as it is today; only its display changes.
- **Make the scene arrive sooner.** From the measurements, take the cheap wins and say what each saved:
  - the 250 ms wait: shorten or drop it if nothing depends on it;
  - start the chunk fetch earlier (a `modulepreload` for the scene's chunk on the Desk routes for signed-in players, or fetch on hydration instead of after display), without adding it to pages that have no scene and without putting three.js in the precache;
  - fetch textures and sheet art in parallel with the chunk instead of after it;
  - draw a first frame before every texture has arrived if the art holds up, then fill in.
  - Target: on a warm cache the holding state is on screen under 1 s on desktop; on a cold cache on the throttled phone the scene's first frame comes at least 30% sooner than before. If a target cannot be met, the report says what stands in the way.
- **Client navigation too:** `/puzzles` to `/` and the header's Casebook link, not only full loads.
- Tests: a CI-tier spec (no WebGL needed) holds the scene's chunk with `page.route` and asserts that, while a scene is expected, the fallback list and the Casebook's page grid are not visible and the holding state is, and that after the time limit or a chunk failure the fallback shows. A `@visual` spec asserts the scene replaces the holding state with no layout shift.
- SPEC §6.3 and §7.1.1: the holding state and the loading order.

**Out**

- The plain view's own design (T282, T283).
- Cutting the scene's triangle or texture budget.
- Putting three.js into the service worker's precache.

## Notes

- T249 hides what follows the hero until the hero arrives (`data-stage-pending` in `stage-frame.tsx`). That solved a layout shift, not this. Don't break it.
- The landing (signed out) is a different page and is not in scope, but check it does not regress: it shares the `(desk)` layout.
- Lighthouse on `/` signed in must not get worse (`pnpm perf:lighthouse`): a poster image has a cost, so size it for the hero and serve it as WebP.
- `preview: true`: chunk and image timing differ on Vercel.

## Acceptance criteria

- [ ] **AC1**: The before measurements exist and show the fault.
  - _Verify (cli):_ the script's table for `/` and `/casebook`, cold and warm, desktop and throttled phone, on `main`; the filmstrip frames showing the list and the grid, in the report.
- [ ] **AC2**: While a scene is expected, the 2D fallback is never displayed; the holding state is, in the hero's box.
  - _Verify (browser):_ the CI-tier spec with the chunk held for 3 s: the shelves and drawer list (Desk) and the page grid (Casebook) are not visible, the holding state is, on full load and on client navigation. Screenshots of the holding state in both themes at 1280 and 390.
- [ ] **AC3**: The fallback still appears where it should: no WebGL 2, reduced motion, plain view, no JavaScript, a failed chunk, and after the time limit.
  - _Verify (browser):_ one test per case; the time-limit case records its reason in `data-desk-failed`.
- [ ] **AC4**: The scene arrives sooner.
  - _Verify (cli):_ the script's after table beside the before one: holding state under 1 s on warm desktop; first scene frame at least 30% sooner on the cold throttled phone, or the report's account of why not, with what each change saved.
- [ ] **AC5**: No layout shift when the scene replaces the holding state, and no Lighthouse regression.
  - _Verify (browser):_ `e2e/footer-layout-shift.spec.ts` passes and a CLS reading of 0 across the swap on `/` and `/casebook`.
  - _Verify (cli):_ `pnpm perf:lighthouse` for `/` signed in, before and after.
- [ ] **AC6**: The holding state passes the art review.
  - _Verify (browser):_ the reviewer's `ART-REVIEW.md` verdict on the holding state and on the swap (a 100 ms filmstrip), both themes, desk and easel, Desk and Casebook.
- [ ] **AC7**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ the script run against the preview through a share link, table in the report; a share link for the user.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass, with the `@visual` desk and casebook specs in the Gates line.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
