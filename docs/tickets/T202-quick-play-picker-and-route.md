---
id: T202
title: "Quick play: the picker, the `pickPuzzle` action and the `/play` route"
milestone: M10
epic: E14
depends_on: []
migrations: false
requires_human: false
preview: false
spec: ["SPEC §3", "SPEC §4.3", "SPEC §7.3", "docs/research/quick-play.md"]
skills: ["zod4"]
---

# T202: Quick play: the picker, the `pickPuzzle` action and the `/play` route

## Context

The user wants a visitor to be able to start a puzzle without choosing one from the library: "any puzzle", or "any crossword". The research and the design are in `docs/research/quick-play.md`; §5 is the specification for this ticket. This ticket builds the mechanism and the route. The buttons that lead to it are T203 and the solved-footer loop is T204.

## Scope

**In**

- **Kinds**, `src/config/quick-play.ts`: the five kinds of research §5.1 (key, label, type keys), plus the constants the picker uses (resume window of 7 days, cold-start difficulty 1). A kind parameter resolves to a named kind first, then to any registered type key; no parameter means every type.
- **Picker**, `src/lib/quick-play.ts`: a pure function (no DB, React or Next imports) implementing research §5.2 in full: resume, type-first choice, today's daily, nearest difficulty to the player's median in authored volume order, earlier dailies newest first, skips, and the "nothing left" result. The random source is a parameter so tests are deterministic. Its types derive from the Drizzle tables, as `src/lib/recommend.ts` does.
- **Data access**, `src/lib/data/quick-play.ts` (`server-only`):
  - the candidates: one cached relational query (`cacheLife("hours")`, `cacheTag("puzzles")`) of every published puzzle outside the trail volume (`TRAIL_VOLUME`), with only the columns the picker reads (id, type key, slug, difficulty, volume sort and position, daily date);
  - the signed-in player's history: solved puzzle ids, and unfinished attempts with saved state and their `lastSavedAt`. The Desk's Continue query in `src/lib/data/desk.ts` already defines "has saved state"; share that definition, do not write a second one.
- **Action**, `src/lib/actions/quick-play.ts`, `pickPuzzle(input)`: reads the session with `getCurrentUser()`, validates the input with a Zod schema (kind; solved ids, resume ids and skip ids as arrays of `z.uuid()` with small maximums), calls data access and the picker, and returns the puzzle's href, or that the kind is finished, or `invalid`. Signed in, the account's history is used and the client's solved and resume ids are ignored. It writes nothing.
- **Local progress summary:** a light reader in `src/utils/local-progress.ts` returning the stored puzzle ids with `startedAt` and `completedAt`, using the cheap shape check only. `readAllProgress` validates every state with Zod and is too heavy for this.
- **Route** `/play` and `/play/[kind]` under `src/app/(app)/`: a static shell (the `Walker`, and the kind's name) with a client component that, after mount, gathers the local summary (signed-out) and this sitting's offered ids from `sessionStorage`, calls `pickPuzzle`, records the offered id and the kind in `sessionStorage` (T204 reads the kind), and replaces the history entry with the puzzle's URL.
  - Kind finished: a short message naming the kind, links to the other kinds that are not the current one, and a link to the Collection.
  - Action failure: an error state with a retry and a link to the Collection (CLAUDE.md: never swallow a failure into an empty state).
  - `<noscript>`: a link to the Collection.
  - An unknown kind is a real 404.
  - `robots: { index: false }`; not added to `src/app/sitemap.ts`.
- **SPEC:** add the routes to §3, and a new §4.7 "Quick play" stating the kinds, the pick rules and the rule that the pick is never part of a cached render.
- **Tests:** `src/lib/quick-play.test.ts` (unit), a `db` project test for the two data-access reads, and `e2e/quick-play.spec.ts`.

**Out**

- Any button or link to `/play` (T203).
- The solved-footer button (T204).
- New content, or dailies for more types (research §6, not ticketed).
- Storing picks, impressions or a rating. Nothing new is tracked.
- A rate limit on `pickPuzzle`: it is a read over a cached list and one indexed query, like `revealEpilogue`.

## Notes

- **Why not a redirecting route handler:** research §5.3. A signed-out player's progress is in `localStorage`, so only the client can say what they have solved.
- **Nothing dynamic in the page render.** The page reads no cookies, headers or search params; the session is read only inside the action. That keeps the shell static and makes a prefetch or a crawler harmless.
- **Cache Components and dynamic segments:** `generateStaticParams` must return at least one param (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-static-params.md`). Return the five named kinds; type-key kinds render on first request. Do not prerender one page per type: builds are kept small on purpose (T159).
- **History.** Use `router.replace`, so Back from the puzzle returns to the page the player pressed Play on. In a Server Action `redirect()` pushes by default (`redirect.md`); returning the href and replacing on the client avoids that and lets the finished state render.
- **Signed-out resume.** Local entries have `startedAt` but no `lastSavedAt`; use `startedAt` for the 7-day window.
- **React effects and Strict Mode:** the pick must run once per visit to `/play`, not twice in development.
- The e2e spec names no puzzle type in its filename, so CI always selects it. Use the existing helpers in `e2e/helpers` to solve a puzzle and to sign up.

## Acceptance criteria

- [ ] **AC1**: The picker is pure and every rule of research §5.2 has a test.
  - _Verify (unit):_ `src/lib/quick-play.test.ts` has a named test for each of: resume within 7 days beats a new pick; an unfinished attempt older than 7 days is not resumed; a solved puzzle is never returned; the type is not the one offered last when another type has an unsolved puzzle; today's unsolved daily comes first within its type; nearest difficulty to the median of the player's solves; difficulty 1 first for a player with no solves; authored volume order breaks a difficulty tie; an earlier daily is offered, newest first, only when the type has no unsolved curated puzzle; an offered id is skipped while another candidate remains and returned when it is the only one; an empty pool returns the finished result. `grep -n "from \"@/db\"\|from \"react\"\|from \"next" src/lib/quick-play.ts` returns only type imports from the schema.
- [ ] **AC2**: The candidates never include an unpublished puzzle or a step of The Snowed-In Case.
  - _Verify (unit, db project):_ a test in `src/lib/data/quick-play.test.ts` seeds a draft, a future-dated puzzle and a trail-volume puzzle beside a published one, and asserts only the published one is returned.
- [ ] **AC3**: Signed out, `/play/crossword` opens a published crossword, and Back returns to the page before it.
  - _Verify (browser):_ from `/puzzles`, navigate to `/play/crossword`; the URL becomes `/puzzles/crossword/<slug>` and the solver renders; `page.goBack()` lands on `/puzzles`. No console errors.
- [ ] **AC4**: Signed out, a solved puzzle is not offered again.
  - _Verify (browser):_ solve the crossword AC3 opened, visit `/play/crossword` in a new tab of the same context, and expect a different slug.
- [ ] **AC5**: Pressing play twice in one sitting without solving gives two different puzzles.
  - _Verify (browser):_ visit `/play/sudoku`, note the slug, go back, visit `/play/sudoku` again; the slug differs.
- [ ] **AC6**: Signed in, a recent unfinished puzzle is resumed, and the account's progress, not the browser's, decides.
  - _Verify (browser):_ sign up, enter a value in a sudoku so its state saves, leave, and visit `/play/sudoku`: the same puzzle opens with the value in place. Then clear `localStorage` and `sessionStorage`, solve that sudoku, visit `/play/sudoku`: a different puzzle opens.
- [ ] **AC7**: `/play` picks across types, a type key works as a kind, and an unknown kind is a 404.
  - _Verify (browser + api):_ `/play` opens a solve page; `/play/kakuro` opens a kakuro; `curl -i http://localhost:<port>/play/not-a-kind` returns `404`.
- [ ] **AC8**: A finished kind says so and offers the other kinds.
  - _Verify (unit):_ a component test renders the client component with a `pickPuzzle` result of "finished" for the crossword kind and finds the message, links to the four other kinds and a link to `/puzzles`, and no link to `/play/crossword`. A second test renders the failure state and finds the retry and the Collection link.
- [ ] **AC9**: The pick is never in a cached render, and the route is not indexed.
  - _Verify (api + code):_ two `curl -s http://localhost:<port>/play/crossword` responses from the production build are identical apart from nonces and contain no `/puzzles/crossword/` href; the HTML has `<meta name="robots" content="noindex">`; `curl -s http://localhost:<port>/sitemap.xml | grep -c "/play"` prints `0`; the build output lists `/play` and the five kinds as static or partially prerendered, not dynamic.
- [ ] **AC10**: SPEC §3 and the new §4.7 describe the route, the kinds and the pick rules.
  - _Verify (code):_ `grep -n "/play" docs/SPEC.md` shows both sections.
- [ ] **AC11**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `PASS`, with `quick-play.spec.ts` in the e2e specs run.
