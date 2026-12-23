---
id: T324
title: "Link the site's Bluesky account: a footer and About link, and the account named in the site's metadata, so people can find and follow it"
milestone: M13
epic: E17
depends_on: []
migrations: false
requires_human: true
preview: false
spec: ["SPEC §6.7"]
skills: []
---

# T324: Link the Bluesky account

## Context

The site has posted to its own Bluesky account since T253, but nothing on the site points to it. A player who wants news of a new puzzle or the next trail has no way to find the account, and the account's posts are the only route to it.

## Scope

**In**

- The account's public profile URL as one constant in `src/config/` (the handle is public; the app password stays in the environment).
- A "Bluesky" link in the site footer (`src/components/shell/site-footer.tsx`) and in the mobile nav sheet, beside the other footer items. It opens in a new tab with `rel="me noopener"`.
- A line on the About page that names the account and says what it posts.
- `<link rel="me">` for the profile in the root layout's head, and the profile in `sameAs` of the site's structured data if the site has any (add none for this).
- Clicks counted the way other outbound links are, if they are counted at all (`docs/analytics.md`). If they are not, leave it.

**Out**

- A follow prompt on the solved footer or after a share. The solved footer already carries Share and the install line; decide on this after T285's review.
- Posting anything new from the account, or accounts on other networks.
- An embedded feed of the account's posts.

## Notes

- **Human:** the user gives the handle, or confirms that the implementer may read it from the account's public posts. Do not read `BLUESKY_HANDLE` out of Vercel.
- The footer is hidden on solve pages under `touch`, so the nav sheet is the only place a phone player sees the link while solving. That is enough.
- The link is plain text like its neighbours. No brand icon or colour (design-system rule).

## Acceptance criteria

- [ ] **AC1**: The footer and the mobile nav sheet each show a Bluesky link to the account's profile, opening in a new tab.
  - _Verify (browser):_ `/` at 1280px and 390px in both themes: the link's `href` is the profile URL and its `rel` contains `me`. Screenshots.
- [ ] **AC2**: The About page names the account with the same link.
  - _Verify (browser):_ `/about` shows the line and the link.
- [ ] **AC3**: The page head carries `<link rel="me">` for the profile.
  - _Verify (cli):_ `curl -s localhost:3000 | grep 'rel="me"'` returns the profile URL.
- [ ] **AC4**: The profile URL appears once in the source, in `src/config/`.
  - _Verify (cli):_ `grep -rn "bsky.app" src` returns the config file only.
- [ ] **AC5**: The behaviour holds on the PR's preview.
  - _Verify (deploy):_ `vercel curl --yes --deployment <preview-url> /` contains the profile URL.
- [ ] **AC6**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm ticket:gates` passes.
