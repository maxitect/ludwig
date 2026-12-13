---
id: T265
title: "Share cards that actually appear: let link-preview crawlers through, a homepage card, and a deterministic card for every puzzle"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: true
preview: true
spec: ["SPEC §4", "SPEC §7.7"]
skills: []
---

# T265: Share cards that actually appear: let link-preview crawlers through, a homepage card, and a deterministic card for every puzzle

**Art review: yes** (docs/tickets/ART-REVIEW.md): the cards are the site's face wherever it is shared.

## Context

The user (2026-12-11): when a link to the site is shared, no image appears. They want:

- a card for the main site, perhaps a capture of the homepage;
- a card for each type page and each puzzle, generated deterministically from our SVG previews with some striking effects.

T251 already built some cards:

- `src/app/opengraph-image.tsx`, the site card;
- `src/app/(app)/puzzles/[type]/opengraph-image.tsx`, a type's representative puzzle, unsolved, through `src/lib/og/card.tsx`, `preview-png.ts` and `@resvg/resvg-js` with fonts in `src/app/fonts/`;
- `about/how-its-made/opengraph-image.tsx`;
- the static `snowed-in/opengraph-image.png`.

Production HTML carries the tags (checked 2026-12-11). `/`, `/puzzles/crossword`, `/puzzles/crossword/paper-round` and `/snowed-in` each have `og:image`, `twitter:card` `summary_large_image` and `twitter:image`. A solve page reuses its type's card.

**So the likely fault is reaching the image, not the tags.** The project's firewall has Bot Protection set to **Challenge** (`vercel firewall status`: Bot Protection Challenge, no custom rules, Bypass needs Pro). On 2026-12-11, a request to `https://ludwigpuzzles.com/` and to `/opengraph-image` got `429` with `x-vercel-mitigated: challenge` for each of these user agents:

- `facebookexternalhit/1.1`
- `Twitterbot/1.0`
- `Slackbot-LinkExpanding 1.0`
- `WhatsApp/2.23`
- Bluesky's `Cardyb`

That test ran from a laptop, so it doesn't prove what real crawlers get: Vercel lets verified bots through by their IP. But WhatsApp, iMessage, Signal, Telegram, Discord and Bluesky's card fetcher are not all verified bots, and a challenged crawler shows no card. This ticket proves the cause first, then fixes it, then makes the cards worth seeing.

## Scope

**In**

### 1. Find out why no card appears

- **Read the firewall's own record** of challenged link-preview fetches: firewall logs or traffic in the dashboard, the Vercel MCP or CLI, or the runtime logs. Check for `/opengraph-image` and for page fetches from known preview agents. The Vercel MCP's firewall config call was refused for lack of access on 2026-12-11; the CLI's `vercel firewall` works.
- **Check each platform with its own tool where one exists:**
  - Facebook's Sharing Debugger;
  - LinkedIn's Post Inspector;
  - an X card check;
  - Bluesky's composer (the link card), or `https://cardyb.bsky.app/v1/extract?url=…`;
  - Slack, Discord, WhatsApp and iMessage, by pasting a link (the user can help: see AC8).

  Record each one's result in the report.
- **Check the images themselves:** size (WhatsApp is reported to drop large images: keep each under about 300 KB), dimensions (1200×630), content type, absolute `https` URLs, `og:image:width` and `height`, and `og:image:alt`. Also check that the `?<hash>` query Next adds isn't a problem for any platform.

### 2. Let link-preview crawlers through

- Make the smallest change that lets preview crawlers fetch pages and card images, while the challenge keeps protecting everything else. Options, cheapest first, to confirm against Vercel's docs for the Hobby plan:
  - a custom firewall rule that skips the bot challenge for the card image paths (`/opengraph-image*`, `**/opengraph-image*`, `/twitter-image*`) and for requests whose user agent is a known preview crawler;
  - Bot Protection set to Log, if a rule can't skip it on Hobby, and only after weighing why Challenge was turned on (unwanted bot traffic against the Hobby limits; see T159 and T172);
  - serving the card images from a path or host the challenge doesn't cover.
- **Any firewall or project setting change needs the user's approval.** Write the exact change (dashboard steps or CLI command), its effect and how to undo it in the report, then hand back. If the change can live in code (`vercel.json`, or the firewall as code if Hobby has it), put it in the PR, and still have the user approve before merge.

### 3. Cards worth sharing

- **The homepage card:** a capture of the landing's title sequence at its finished frame, made by a script (Playwright plus `sharp`, like `scripts/dev/make-og.ts`). Commit it as a static PNG beside `src/app/opengraph-image.tsx`, or have that route draw something as good. Use the unofficial wording T251 set. No show stills, logos or BBC artwork.
- **A card for every puzzle:**
  - add `opengraph-image` to the solve route (`src/app/(app)/puzzles/[type]/[slug]/`);
  - draw the puzzle's own preview, unsolved and read through `load.ts` only, so it can never show a solution (as T251's type card does);
  - add its title, type and difficulty, and effects seeded by the slug so each card is unique and identical on every render. For example: the house grain, an ink splat, a bullet hole, a torn edge, a red-pencil ring, or a slight rotation of the paper. Use only the design system's tokens and brand parts (`src/components/brand/`);
  - write `og:image:alt` for each card.
- **Type cards:** restyle them in the same family, so a type card and a puzzle card look related.
- **Never early, never a spoiler.**
  - A daily or trail puzzle that isn't released yet has no card: a 404, like its page.
  - Room 12 in 3D and the other 3D scenes use their rendered still (`pnpm scenes:render`) or Exhibit A, not a WebGL capture at request time.
  - No card shows answers, solved states or a filled grid.
- **Cost.** Respect the Hobby limits (T159, T172):
  - prefer cards built once and cached for days (`cacheLife("days")` or longer, `cacheTag("puzzles")`), or static at build where the count allows;
  - measure the build time and ISR writes this adds, and say in the report how many cards a fresh deploy writes;
  - don't add a per-request render that misses the cache.
- **SPEC** §4 (or wherever T251 described the cards) and §7.7: the card rules, the firewall change and the cost.

**Out**

- Changes to the cards' copy rules ("unofficial", no show imagery: T251).
- New share buttons (T252).
- Turning off the bot challenge for everything.

## Notes

- Read `docs/tickets/done/T251-search-basics.md` and `docs/tickets/reports/T251.md` first: fonts, the resvg pipeline and the copy rules are there. `src/puzzles/previews` and `src/puzzles/sample-payloads` feed the previews (T129).
- Verify production through the deployment with `vercel curl --yes --deployment <url> <path>`. A plain `curl` to ludwigpuzzles.com is challenged and proves nothing on its own; it only shows what an unverified agent gets.
- After any fix, re-check AC1's agents with plain `curl -A '<agent>'` against `https://ludwigpuzzles.com/<card path>`: they should now get `200 image/png`.
- Social platforms cache cards. A platform that already fetched a page while it was challenged may show nothing until its cache expires or its debugger re-scrapes it. Say which platforms can be forced to re-scrape.
- Trail and daily pages: check that a share of `/snowed-in` and of today's daily shows its card.

## Acceptance criteria

- [ ] **AC1**: The report names the cause of the missing cards, with evidence from the firewall's record and each platform's tool.
  - _Verify (deploy):_ log lines or dashboard captures, plus each platform's debugger result, before the fix.
- [ ] **AC2** (human): with the user's approval, link-preview crawlers reach pages and card images on production, and other traffic is still challenged.
  - _Verify (deploy):_ after the change, a plain `curl -A` with each preview agent from AC1 gets `200` for a page and `200 image/png` for its card, while a generic scripted agent still gets the challenge.
- [ ] **AC3**: Every public puzzle has its own deterministic card, with no spoiler, and an unreleased puzzle has none.
  - _Verify (unit + cli):_ two renders of one puzzle's card are byte-identical. A test checks that the card's inputs come from `load.ts`, not the solution. An unreleased daily's card URL returns 404 locally.
- [ ] **AC4**: The homepage has its new card, and type cards match the puzzle cards' family.
  - _Verify (browser):_ the cards for `/`, three type pages and five puzzles of different types, at 1200×630 in `.verification/T265/`.
- [ ] **AC5** (art review): the cards are striking and on-brand, and read at thumbnail size.
  - _Verify (browser):_ the reviewer judges the AC4 set at full size and at 300 px wide.
- [ ] **AC6**: Every card is under 300 KB, 1200×630, served as `image/png` or `image/jpeg`, with `og:image:alt`.
  - _Verify (cli):_ a script over every card URL on the preview prints size, dimensions and type, and fails past the limits.
- [ ] **AC7**: The build and the ISR writes stay within the Hobby limits.
  - _Verify (deploy):_ build time and the number of card entries a fresh deploy writes, in the report, against T172's figures.
- [ ] **AC8** (human): a shared link shows its card on Bluesky, WhatsApp and iMessage.
  - _Verify (deploy):_ after merge, the user (or the orchestrator through a debugger) shares `/`, a type page, a puzzle and `/snowed-in`, and the cards appear. Results recorded in the report.
- [ ] **AC9**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints `GATES PASS`.
