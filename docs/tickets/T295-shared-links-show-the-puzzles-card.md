---
id: T295
title: "A shared link shows the puzzle's own card: `/go/<tag>` links carry the card of the page they lead to (art review)"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: false
preview: true
spec: ["SPEC §7.7", "SPEC §4.5"]
skills: []
---

# T295: A shared link shows the puzzle's own card

## Context

T265 built a card for every puzzle, drawn from the same preview as the in-app card (`src/app/(app)/puzzles/[type]/[slug]/opengraph-image.tsx`, `src/lib/og/`). It works: a puzzle's own address returns its own `og:image`. But nobody shares that address. The Share button sends `/go/share-solve?to=<path>` or `/go/share-daily?to=<path>` (`src/utils/share-text.ts`), and `/go/[tag]` is one static page per tag that sets no metadata and reads `?to=` in the browser only (`src/app/go/[tag]/page.tsx`, `go-forward.tsx`). A link-preview crawler runs no script, so every shared result shows the plain site card and the title "Ludwig.". T265 tested pages from the sitemap and missed it. The same fault hides the `/snowed-in` card behind `share-trail` and `bsky-trail`.

## Scope

**In**

- A `/go/<tag>` link returns the title, description and `og:image` of the page it leads to, for crawlers that run no script. Pick one of these, and say why in the report:
  1. The target moves into the path (`/go/share-solve/<type>/<slug>`), with `generateMetadata` reusing the target's own. Path counting on Hobby keeps working; weigh one cached page per shared puzzle against T172, and fold the tag back together in the `/admin/traffic` tag view.
  2. `generateMetadata` on the present route reads `searchParams`. Smallest change, and links already shared start working, but the route stops being fully static, which T252 chose on purpose; measure what that costs.
  3. Share the page's own address and count the tag some other way. Hobby counts paths only, so say what is lost.
- Whichever is chosen: the target goes through `safeRedirectPath`; a locked, hidden or unreleased puzzle falls back to the site card and leaks nothing; an unknown tag is still a 404; `/go/` pages stay out of the index.
- Tag counts on `/admin/traffic` and in `docs/analytics.md` still read one figure per tag. Update the doc's method if the path shape changes.
- Links already in the wild (the old `?to=` form) keep forwarding.
- `scripts/dev/check-og-cards.mts` checks the address the Share button produces, not only sitemap pages.
- **Art review of the cards as they land in a real preview.** Take the card for one puzzle of each kind (a grid, a chess position, a cipher, a word puzzle, the 3D room, a daily) and judge it at the size chat apps and social sites show it, in a light and a dark client. Fix what reads badly at that size: preview too small or too faint, title cut off, weak contrast. Cards with no preview art are T298's.

**Out**

- Picture previews missing from cards (spot the difference, pictogram cipher): T298.
- New preview art (T299).
- Changing what the share text says.

## Notes

- Platforms cache cards. A fix shows on a fresh address at once; an address already shared may show the old card for days. Verify with addresses never fetched before.
- Production challenges a plain `curl`; the crawler rule from T265 lets link-preview user agents through. Verify on the preview with `vercel curl` and a crawler user agent.

## Acceptance criteria

- [ ] **AC1**: The exact address Share produces for a library puzzle and for a daily returns that puzzle's title and card, with no script run.
  - _Verify (unit):_ A test takes `buildShare` output for a puzzle and asserts the route's metadata names that puzzle's card.
  - _Verify (deploy):_ `vercel curl --yes --deployment <preview-url> '<share path>' -- -A Twitterbot/1.0` shows `og:image` pointing at the puzzle's card and `og:title` with its title; fetching that image returns `200 image/png`.
- [ ] **AC2**: `share-trail` and `bsky-trail` links return the `/snowed-in` card.
  - _Verify (deploy):_ The same check on `/go/bsky-trail` to `/snowed-in`.
- [ ] **AC3**: A link to a locked, hidden or unreleased puzzle returns the site card and no title, and an off-site or malformed target lands on `/`.
  - _Verify (unit):_ Cases for a drawer puzzle, a puzzle with a future `publishedAt`, `to=https://example.com` and an unknown tag.
- [ ] **AC4**: Tag counts still read as one figure per tag, old `?to=` links still forward, and `/go/` pages are not indexable.
  - _Verify (browser):_ Open an old-form and a new-form link; both arrive at the puzzle. `/admin/traffic` on seeded data shows one row per tag.
  - _Verify (code):_ `robots` on the route; `docs/analytics.md` matches the path shape.
- [ ] **AC5**: The art review is in the report: six cards, each at preview size in a light and a dark frame, with what was changed.
  - _Verify (browser):_ Screenshots in `.verification/T295/`; the verdict lists each card as clear or fixed.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes; `pnpm tsx scripts/dev/check-og-cards.mts` covers a share address.
