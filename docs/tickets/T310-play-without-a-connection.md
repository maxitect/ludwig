---
id: T310
title: "Play without a connection: puzzles you have opened, and this week's set, kept on the device and solvable offline, checked when the connection returns"
milestone: M7
epic: E12
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.1.1", "SPEC §4.3", "SPEC §4.5", "SPEC §7.4.4"]
skills: []
---

# T310: Play without a connection

## Context

The service worker (T118) keeps the app's code and six public pages. It never keeps a puzzle: every solve page is `NetworkOnly`, so offline a player can open the Collection and then nothing in it. SPEC §7.1.1 lists offline solving as not done. An installed app that cannot be played on a train is most of the reason people stop opening it.

**The strategy, decided for this ticket: automatic and small, never the whole library.**

- **Kept without asking:** every puzzle page a player opens, on the website and in the installed app.
- **Fetched ahead, without asking, in the installed app only:** this week's set, which is today's dailies and the week's pair.
- **Fetched ahead on request, on the website:** the same set, from one button on `/this-week`.
- **Not offered: "download everything".** Three reasons. A check needs the server, because solutions never reach the client (the hard rule, SPEC §7.4.4), so an offline library could be filled in but never marked; a week's worth is what a player without signal for a day can use. Every published puzzle fetched by every browser would spend the Hobby plan's CDN and ISR allowance (SPEC §7.7) on pages nobody opens. And it is disruptive: megabytes on a phone's data plan for a visit that may last one puzzle.

## Scope

**In**

- **Design note first**, at the top of the report: what is cached, when, how a signed-in player's copy stays free of their session, what happens on a deploy, and the offline states of the solver. Then build.
- **Solve pages are cached as guest copies.** `/puzzles/[type]/[slug]` joins the cacheable paths. The copy the worker stores must be the signed-out page whoever is looking: the worker makes its own request for the cache with credentials omitted, and the existing guest-marker rule (`isGuestResponseBody`) still decides whether it is stored. Online, a signed-in player is always served the network response, as now (network first, no timeout). A locked drawer's guest copy is the locked page, and an unpublished or unreleased puzzle is a 404, so neither can put hidden content in the cache.
- **What a puzzle needs beyond its page:** the images of the picture types (`public/spot-difference`, `public/scene-difference`) are cached with the page that uses them, and only then. The three.js scenes stay out (T162): offline, the 3D room and the Desk show their existing still.
- **This week's set, ahead of time.** A list of this week's solve URLs (today's dailies for each type that has one, and the week's pair), read from data the site already serves. In standalone mode the worker fetches the set after launch, when online and idle, once a day. On `/this-week`, a browser tab gets a button, "Keep this week's puzzles for offline", that does the same and then says what was kept. Skip the automatic fetch when the browser reports `saveData` or a `2g` connection.
- **A bound.** One cache for saved puzzles, capped by count (start at 40 pages, oldest out first) so storage and requests stay small. State the measured size of a full cache in the report.
- **A deploy must not empty or break the saved set.** Today the worker deletes the page cache on activation, because a saved page names the old build's script files. Keep that rule, and after activation re-fetch the saved URLs (the bounded list, in the background, when online). If the device is offline at that moment the old copies must still open: keep them until their replacements have arrived.
- **Solving offline.** With the page served from the cache:
  - the board works, and progress is kept on the device through the existing local progress store (`src/utils/local-progress.ts`), for signed-in players too while offline;
  - Check, hints and reveals, which are Server Actions, are not attempted: the controls say the device is offline and that the answer will be checked when the connection returns, and nothing throws;
  - when the connection returns with the page still open, Check works again in place; a player who had pressed Check offline has it run then, once;
  - a signed-in player's offline progress reaches their account through the existing merge (`src/lib/actions/merge.ts`, T020) when they are next online, never overwriting a newer attempt on the server.
- **The offline page says what there is to play.** `/offline` lists the saved puzzles (read from the cache on the client) as links, under its existing message, and the Collection's offline copy marks which of its links will open.
- **Signing out** clears nothing extra: the saved copies are guest copies. Confirm that no cached response contains a name, an attempt or a completion.
- `e2e/offline.spec.ts` extended; its present guarantees (no session-dependent response cached, forged guest marker, signed-in online sees their account) keep passing unchanged, apart from the assertion that solve paths are never cached, which becomes "cached only as a guest copy".
- SPEC §7.1.1 rewritten for the new rules, including the "Not done" line and the removal recipe; §4.5 gains the offline state of the footer.

**Out**

- Any solution, answer hash or checker on the device. A check always needs the server.
- Downloading the library, a type, or past weeks.
- Background sync, periodic sync and web push: Safari supports none of them, so a queue that depends on them would work on one platform. The check runs when the page is open and online.
- The Casebook, Settings and the Desk offline. They are session pages and stay uncached.
- `experimental.useOffline` in Next (SPEC §7.1.1 says to revisit it once stable; it is not).
- Counting offline use: T309's events are sent when online only; nothing is queued.

## Notes

- Read SPEC §7.1.1, `src/app/sw.ts`, `src/utils/offline-cache.ts` and T118's report before designing. The guest-marker rule and the "no timeout" rule exist to stop a signed-in visitor being served someone-shaped or stale content; do not weaken either. The credentials-omitted fetch is a second request for the same page: make it only for a page not already saved, so a visit costs one extra request once, not every time.
- The solve page streams: the shell arrives first and the puzzle inside a `Suspense` boundary. The cached copy must be the whole response, and the guest marker must be in it. Check a crossword, a chess position and a picture type, since their payloads differ most.
- A client navigation offline fails its RSC request and falls back to a document navigation, which the worker serves (SPEC §7.1.1). Confirm that holds for a link from the cached Collection to a saved puzzle, and from `/offline`.
- The hashed chunks a puzzle type needs are precached already (all of `.next/static` except three.js). Confirm a type whose solver is loaded lazily opens offline without having been opened online in that build.
- Requests the set costs: at most about a dozen pages a day for an installed app, and the bounded list again after each deploy. Merges to `main` are batched (SPEC §7.7), so that is a few times a week. Say in the report what one installed app costs a week in requests.
- Offline detection: `navigator.onLine` says "online" on a network with no route. Treat a failed action as offline as well, and return to normal on the next success, so the controls never get stuck in either state.
- The trail's steps are ordinary solve pages. A step not yet released is a 404 for a guest and must not be saved; a released one may be.
- iOS evicts a site's caches after about seven days without a visit unless the app is installed. Nothing to build; say it in the report so the behaviour is not a surprise.
- Playwright blocks service workers by default; `offline.spec.ts` opts in with `serviceWorkers: "allow"` and runs against the production build.

## Acceptance criteria

- [ ] **AC1**: The design note covers what is cached and when, the guest-copy mechanism, the deploy behaviour and the solver's offline states.
  - _Verify (cli):_ first section of `docs/tickets/reports/T310.md`.
- [ ] **AC2**: A puzzle opened online opens offline and can be filled in, for a signed-out and a signed-in player, and progress survives a reload offline.
  - _Verify (browser):_ a spec opens a crossword, a sudoku, a reverse chess position and a spot-the-difference online, goes offline, reopens each, makes a move, reloads and finds the move, in both sign-in states.
- [ ] **AC3**: No cached response holds anything from a session, and no solution reaches the device.
  - _Verify (browser):_ signed in with a named account and a part-solved attempt, visit the same four pages; every cached body contains the guest marker and none contains the name, the attempt's state or a completion. A locked drawer's cached copy is the locked page.
  - _Verify (code):_ `git grep` shows no import of `load-solution.ts` or `check.ts` from the worker, the cache rules or any client module; the cached bodies contain no column marked (S) in SPEC §7.4.4.
- [ ] **AC4**: Offline, Check, hint and reveal say the device is offline and raise no error; back online, Check works without a reload, and a Check pressed offline runs once.
  - _Verify (browser):_ go offline on a solved-but-unchecked grid, press Check, expect the offline line and no page error; go online, expect the solved state. Screenshots of the offline state in both themes at 1280px and 390px.
- [ ] **AC5**: A signed-in player's offline progress reaches their account when they are next online and never replaces a newer server attempt.
  - _Verify (browser):_ fill half a grid offline, go online, open the puzzle on a second context as the same account and find the progress.
  - _Verify (unit):_ the merge rule's case for an older local entry against a newer server attempt.
- [ ] **AC6**: In standalone mode this week's set is fetched once a day without a press; in a tab only after the button on `/this-week`; neither runs with `saveData` set; the cache never exceeds its cap.
  - _Verify (browser):_ display mode emulated: count the worker's fetches on a first launch, a second launch the same day and with `saveData`; in a tab, none before the press and the set after. Open 45 puzzles and count the cache.
  - _Verify (cli):_ the report states the measured bytes of a full cache.
- [ ] **AC7**: After a new build's worker activates, every saved puzzle still opens offline, including when activation happened offline.
  - _Verify (browser):_ against two builds served in turn on the ticket's port: save three puzzles on the first, switch builds, let the worker activate online, go offline and open all three; repeat with the device offline during activation.
- [ ] **AC8**: `/offline` lists the saved puzzles as working links, and an unsaved puzzle's link still lands on `/offline`.
  - _Verify (browser):_ offline, follow a listed link and an unlisted one. Screenshots in both themes at 1280px and 390px.
- [ ] **AC9**: The existing offline guarantees still hold, and the three.js chunks are still never precached.
  - _Verify (browser):_ `pnpm test:e2e offline` passes on the desktop, mobile and iphone projects.
- [ ] **AC10**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ through a share link in a headless browser with service workers allowed: open two puzzles, go offline, reopen both; `vercel curl` shows `/serwist/sw.js` still served with its no-store and CSP headers.
- [ ] **AC11**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
