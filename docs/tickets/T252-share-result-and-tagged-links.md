---
id: T252
title: "Share your result: a spoiler-free share on every solve, and tagged `/go/<tag>` links that Web Analytics can count on the free plan"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4", "SPEC §7.7"]
skills: []
---

# T252: Share your result: a spoiler-free share on every solve, and tagged `/go/<tag>` links that Web Analytics can count on the free plan

## Context

Nothing on the site can be shared. A solved daily that a player can post to a chat or a group is the cheapest way for players to bring in other players. On the Hobby plan, Web Analytics answers only by path, referrer hostname, country, device, OS and browser: UTM dimensions, flags and custom events all return 402 (checked through the API on 2026-12-09; T177 was dropped for the same reason). Links opened from chat apps and mail have no referrer. A **distinct landing path** is the one tag Hobby can count, so shared links carry one.

## Scope

**In**

- **Tagged links, `/go/<tag>`:**
  - A page whose path is the tag. It records a page view (`/go/<tag>` in Web Analytics), then sends the visitor on with `router.replace` to the target in `?to=`. The target must be a same-origin path (anything else goes to `/`).
  - Tags come from one list in `src/config/` (for example `share-daily`, `share-solve`, `bsky-trail`, `hn`, `reddit-puzzles`) and the page is static per tag (`generateStaticParams`, `dynamicParams = false`), so an unknown tag is a 404 and tags never create new ISR entries. The target is read on the client, so `?to=` adds no cache variants.
  - Confirm the page view of `/go/<tag>` is sent before the replace (the analytics script must have loaded). If it is not, delay the replace until it is, with a short timeout. Prove it on production.
  - Tags are opaque slugs. Never a person's name, email address or organisation.
- **The share action** in the solved footer (T122) of every puzzle:
  - One button, "Share". On devices with the Web Share API it calls `navigator.share`; elsewhere it copies to the clipboard and says so.
  - The text is spoiler-free. Puzzle name or "Daily <kind>, <date>", time taken, hints used, and the current streak when signed in. One line per fact, no emoji grid. A tagged link to the puzzle: `/go/share-daily?to=<path>` for dailies, `/go/share-solve?to=<path>` otherwise.
  - It works signed out, from local progress (T020).
  - It never includes an answer, a grid, a move or anything typed by the player.
- **`docs/analytics.md`:**
  - Replace the opening line with a short "What the Hobby plan gives us" section: page views and visitors by path, referrer hostname, country, device, OS, browser and route; 31 days' history (hence the local archive); 50K events a month. Not available: UTM, flags breakdown, custom events (all 402).
  - Add the tag list, how to make a tagged link, and the Vercel MCP query that counts each tag (`aggregate_pageviews` by `requestPath` with `startswith(requestPath, '/go/')`).
- **SPEC:** the share action in §4 (the shared solved footer), and the tag mechanism and its no-personal-data rule in §7.7.

**Out**

- Per-type picture grids (Wordle-style squares).
- Share images, or an image attached to the share.
- Custom events, UTM parameters, Web Analytics Plus or any paid add-on.
- Posting anywhere (T253, T254).

## Notes

- `useSearchParams` needs a `<Suspense>` boundary under Cache Components; read the Next 16 docs in `node_modules/next/dist/docs/`.
- The solved footer is shared by every type, so one change covers all of them. Check the types with their own solved states (gears accuse, reverse chess modes, the trail steps). Trail steps share with the trail's own landing as the target, never the next step.
- `navigator.share` rejects when the user cancels; that is not an error to show.
- The archive (`scripts/dev/traffic-archive.mts`) already stores per-path rows, so `/go/` tags are archived with no change. Confirm in the report.

## Acceptance criteria

- [ ] **AC1**: A tagged link records its tag and lands on the target.
  - _Verify (deploy):_ on production after merge, open `/go/share-solve?to=/puzzles` in a real browser; it ends on `/puzzles`. Within the hour, the `docs/analytics.md` query returns `/go/share-solve` with at least 1. Paste the tool output.
- [ ] **AC2**: Unknown tags and off-site targets are refused.
  - _Verify (browser):_ `/go/nope` is a 404; `/go/share-solve?to=https://example.com` and `?to=//example.com` land on `/`.
- [ ] **AC3**: Tags add no cache entries.
  - _Verify (deploy):_ on the preview, two different `?to=` values on one tag both return `x-vercel-cache: HIT` after the first request.
- [ ] **AC4**: Share works signed out and signed in, and the text is spoiler-free.
  - _Verify (unit):_ a Vitest file builds the share text for a daily and a non-daily, signed in and out, and asserts it holds no answer field from the type's `answerSchema`.
  - _Verify (browser):_ solve one puzzle signed out at 390px (Web Share stubbed) and at 1280px (clipboard). Take screenshots of the footer in both themes, and record the shared text.
- [ ] **AC5**: Cancelling the share sheet shows no error.
  - _Verify (browser):_ stub `navigator.share` to reject with `AbortError`; no toast or console error.
- [ ] **AC6**: `docs/analytics.md` states what Hobby gives and how to count tags.
  - _Verify (cli):_ run the documented query against production and paste the output.
- [ ] **AC7**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
