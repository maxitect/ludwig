---
id: T251
title: "Search basics: every public puzzle in the sitemap, a robots file, descriptions that say what the page is, link previews everywhere, and Search Console"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: true
preview: true
spec: ["SPEC §7.7"]
skills: []
---

# T251: Search basics: every public puzzle in the sitemap, a robots file, descriptions that say what the page is, link previews everywhere, and Search Console

## Context

Search is the site's only steady source of new visitors, and people look for the show's puzzles by name ("Ludwig reverse chess puzzle", "Ludwig gear puzzle"). The sitemap (`src/app/sitemap.ts`) lists seven routes and no puzzle pages. There is no `robots` file, no `metadataBase`, and only `/snowed-in` has a link-preview image, so a link pasted into a chat or a social post shows up bare.

## Scope

**In**

- **`src/app/robots.ts`:** allow everything public. Disallow `/dev`, `/api`, the auth pages, `/settings`, `/unsubscribe`, `/unsubscribed` and `/snowed-in/confirm`. Point to the sitemap.
- **The sitemap lists every public page:** the current routes, every type page (`/puzzles/<type>`) and every solve page a signed-out visitor can open today. Leave out locked-drawer puzzles, unreleased trail steps and dailies dated after today. Give each entry a `lastModified` where the data has one. The read is cached (`use cache`, tag `puzzles`) and revalidated at most once a day, so the sitemap never adds ISR writes per request (SPEC §7.7).
- **Metadata:**
  - `metadataBase` set to the production origin, and a root title template, so pages stop spelling out `| Ludwig.` by hand.
  - `alternates.canonical` on every indexable page, so the `/` to `/desk` rewrite and query strings never count as duplicates.
  - A real `description` on the landing, hubs, type pages and solve pages. It names the show and the puzzle kind and says the site is an unofficial fan site, e.g. "Reverse Chess: deduce the last move, as in episode 4 of the BBC drama Ludwig. A free, unofficial fan puzzle." Type pages take a one-line blurb from the registry, added to the type contract if it is missing. Solve pages use the type blurb plus the puzzle's title. No description contains or hints at an answer.
- **Link previews:**
  - A site-wide `opengraph-image` in the brand: the wordmark, "Unofficial fan site" and design tokens only, in both themes' palette (Paper is fine as the single image).
  - A per-type image for `/puzzles/<type>` and its solve pages. It is drawn from the T129 preview engine in its unsolved state, so it can never show a solution. It reads only through `load.ts`; never through `load-solution.ts` or `check.ts`.
  - `twitter:card` is `summary_large_image`.
- **Search Console (human step):** the user creates a Domain or URL-prefix property for `ludwigpuzzles.com`. Verification goes through `metadata.verification.google`, with the token in an env var (a verification token, not a secret), or through a DNS TXT record if the user prefers. A Vercel DNS change needs the user's approval. The user then submits `/sitemap.xml`. The implementer adds the env var name and states the exact steps in the report.
- **SPEC §7.7:** the sitemap's caching rule and the metadata rules (canonical, description wording, the preview image never shows a solution).

**Out**

- Structured data (JSON-LD) and per-puzzle (rather than per-type) preview images.
- Changing page copy, headings or routes for keywords.
- The share button (T252) and any posting (T253, T254).

## Notes

- Read `node_modules/next/dist/docs/` on `sitemap`, `robots`, `generateMetadata`, `metadataBase` and `opengraph-image` (file convention and `ImageResponse`) before writing code. Next 16 may differ from what you remember.
- Fonts in `ImageResponse` must be the brand fonts loaded as data; check that the files the brand uses can be embedded.
- The puzzle-lock check already used by `generateMetadata` (`getPuzzleLock`) is the source of truth for "locked"; reuse it, or the same query, for the sitemap.
- The repo is public: no traffic figures in the report (put them in the main checkout's `.private/`).

## Acceptance criteria

- [ ] **AC1**: `robots.txt` allows public pages, disallows the listed paths and names the sitemap.
  - _Verify (deploy):_ `vercel curl --yes --deployment <preview-url> /robots.txt` shows the rules and the `Sitemap:` line.
- [ ] **AC2**: The sitemap lists every public type and solve page, and no locked, unreleased or future page.
  - _Verify (unit + deploy):_ a Vitest file in the `db` project seeds one locked puzzle, one future daily and one unreleased trail step and checks they are missing while an ordinary puzzle is present. On the preview, `/sitemap.xml` holds the expected count, equal to a `run_sql` count of public puzzles on the preview's Neon branch.
- [ ] **AC3**: Every indexable page has a canonical URL and a description that names the kind of puzzle and says "unofficial".
  - _Verify (browser):_ a headless script reads `<link rel=canonical>` and `<meta name=description>` on `/`, `/puzzles`, `/reverse-chess`, `/gears`, one type page and one solve page per type, and fails on a missing or duplicate value.
- [ ] **AC4**: A link preview shows an image on the landing, a type page and a solve page, and the solve page's image shows no solution.
  - _Verify (browser):_ fetch each `og:image` URL and save the PNGs to `.verification/T251/`. Inspect them for a solved state on three types with visible grids (crossword, sudoku, reverse chess).
  - _Verify (code):_ `grep` shows the image routes never import `load-solution` or `check`.
- [ ] **AC5**: The sitemap adds no ISR write per request.
  - _Verify (deploy):_ request `/sitemap.xml` three times on the preview; `x-vercel-cache` shows a hit after the first.
- [ ] **AC6**: Lighthouse SEO scores 100 on the fixed URL list.
  - _Verify (cli):_ `pnpm build && pnpm perf:lighthouse` and paste the SEO column.
- [ ] **AC7** (human, after merge): Search Console verifies the domain and accepts the sitemap.
  - _Verify (deploy):_ the user confirms the property is verified and the sitemap status is "Success". Record the date in the report.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
