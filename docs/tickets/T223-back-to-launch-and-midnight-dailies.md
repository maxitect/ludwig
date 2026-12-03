---
id: T223
title: The solve page's back link returns to where the puzzle was opened, and new dailies reach their shelf at midnight
milestone: M10
epic: E14
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §4.5", "SPEC §4.6", "SPEC §4.7"]
skills: []
---

# T223: The solve page's back link returns to where the puzzle was opened, and new dailies reach their shelf at midnight

## Context

User feedback (2026-12-03). The solve page's back link always goes to the puzzle type's page ("Back to <type>"). It should go back to where the player opened the puzzle: the Desk, the Reverse Chess or Gears hub, This Week, the Collection, the type page, or `/play`. Separately, a daily is released by its `published_at` and its own page switches at London midnight. But the type page's Daily shelf and the quick-play candidate pool are cached for hours (`cacheLife("hours")`, T205 and T209 reports), so today's daily appears there late. They should expire at the next London midnight instead.

## Scope

**In**

- **Back link.** The solve page's back link goes to the page the player came from. If the player arrived from outside the site or by a direct link, it falls back to the type page, as now. Label it for the destination ("Back to the Desk", "Back to Reverse Chess", "Back to This Week", "Back to the Collection", "Back to <type>"). From `/play` (a random pick) it goes back to the page the Play button was pressed on, not `/play` itself. Prefer a solution that keeps the solve page's cached shell (no per-request read of the referrer in a cached render). For example, the launching link carries the origin, or the client reads it after hydration, then validates it against a list of internal routes. Never echo an arbitrary URL.
- Trail steps keep their own trail wording and links (T194).
- **Midnight expiry.** The type page's Daily shelf, the quick-play candidates and any other cached list that includes dailies expire at the next London midnight (`src/utils/london-time.ts`) rather than after a fixed number of hours. A daily dated today must appear on its shelf and in `/play/<kind>` from 00:00 London, without a deploy. Keep the ISR write budget (T159, T172): one expiry a day per cached list, not more.

**Out**

- The "Another <type> puzzle" label (T222).

## Notes

- Read `node_modules/next/dist/docs/` for `cacheLife` with a computed `expire`/`revalidate`, and for Cache Components rules.
- The bullet-hole view transition into the Collection (T123) and the flush of the pending autosave on navigation (T075) must keep working with the new back link.

## Acceptance criteria

- [ ] **AC1**: A puzzle opened from each of the Desk, `/reverse-chess`, `/gears`, `/this-week`, `/puzzles`, a type page and the header Play button has a back link to that page, labelled for it.
  - _Verify (browser):_ an e2e case for each.
- [ ] **AC2**: A puzzle opened directly, by a crafted origin, or from another site has its back link on its type page.
  - _Verify (browser):_ e2e.
- [ ] **AC3**: A daily dated today appears on its type page's Daily shelf and is offered by `/play/<kind>` at London midnight, without a deploy.
  - _Verify (db):_ a test that sets the clock past midnight and reads the cached list's computed expiry; plus a run against `pnpm start` with a daily dated today seeded after the first render.
- [ ] **AC4**: Cached lists still expire at most once a day each.
  - _Verify (code):_ the `cacheLife` values, quoted in the report.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ back links from the Desk and a hub on the preview.
- [ ] **AC6**: Gates pass.
  - _Verify (cli):_ `pnpm ticket:gates` prints PASS.
