---
id: T253
title: "Trail launch posts: the site's Bluesky account posts each clue as it opens and on the night of the special, and the owner gets the forum posts ready to paste"
milestone: M13
epic: E17
depends_on: [T251, T252]
migrations: false
requires_human: true
preview: true
spec: ["SPEC §5.3", "SPEC §7.3", "SPEC §7.7"]
skills: ["resend:email-best-practices"]
---

# T253: Trail launch posts: the site's Bluesky account posts each clue as it opens and on the night of the special, and the owner gets the forum posts ready to paste

## Context

The Christmas special (`AIR_DATE` in `src/config/trail.ts`, 26 December, 9pm BBC One) is the moment of peak interest in the show. The trail opens one step a day from 20 December, with the last step on the air date. Posting by hand at the right moments is easy to miss. Where a channel's API and rules allow automated posting, the site posts for itself. Where they don't (Reddit and TV forums), the owner gets the copy and the tagged links in one email at the right time and posts by hand.

**Time-critical:** merged and dry-run on production before 19 December. If it misses step 1, it still posts the later steps and the night of the special.

## Scope

**In**

- **The channel check, first.** From current docs, confirm for each of these whether automated posting from a server is allowed and free, and put the answer with sources at the top of the report:
  - **Bluesky** (AT Protocol, app password): expected yes.
  - **Mastodon:** only if the user wants an account.
  - **Reddit:** its API terms and the target subreddits' self-promotion rules.
  - **X:** whether the current free API tier can post.

  Automate only the channels that pass. Everything else goes in the owner email.
- **Posts, from one config** in `src/config/` derived from the trail helpers (`stepReleaseDate`, `AIR_DATE`), never from hard-coded dates:
  - One post per step on its release day, around 08:00 UK. The post names the step's title (only once it is public), says how many steps are left, and links to `/go/bsky-trail?to=/snowed-in`.
  - One post on the air date in the late afternoon ("Tonight at 9pm on BBC One…", with the final step open).
  - Every post says the site is an unofficial fan site.
  - Every post carries the T251 link-preview card.
  - No show stills, logos or artwork, and no tagging or mentioning of the broadcaster's, the producers' or anyone's accounts.
  - Hashtags come from the config, and the user approves them in review.
- **Scheduling uses the existing crons:** `/api/cron/favourite-digest` (08:00 UTC) and `/api/cron/streak-nudge` (17:00 UTC), as T188 did. No new cron (Hobby limits). One function per run:
  - It posts whatever is due and not yet posted.
  - It is idempotent with no new table: before posting, it reads the account's own recent posts and skips a post whose tagged link and step are already there.
  - A failure in it never fails or blocks the existing cron's own work, and the reverse.
  - It does nothing before step 1's date or after the air date.
- **The owner email,** through Resend, to `CONTACT_EMAIL` on step 1's day and on the air date, from the same runs. It holds ready-to-paste text for each hand-posted community: title and body per community, each with its own `/go/<tag>` link (tags added to T252's list), plus a one-line reminder of that community's self-promotion rule. Sent once per date, using the same idempotency idea (a Resend idempotency key per date).
- **A dry-run mode** (`TRAIL_POSTS_DRY_RUN=1`, the default on previews) that logs each post and email instead of sending them. A `scripts/dev/` command prints every planned post with its date, for the user's review.
- **Human steps,** listed in the report with exact instructions:
  - The user creates the Bluesky account. A domain handle (`ludwigpuzzles.com`) needs a DNS TXT record, which needs the user's approval.
  - The user writes a bio saying "unofficial fan site".
  - The user creates an app password. The implementer adds it to Vercel production env without printing it, with the user's approval.
- **SPEC §7.3** (the owner email) and **§7.7** (the crons' extra duty and the dry-run rule).

**Out**

- Replies, follow-backs, DMs, likes or any interaction beyond the scheduled posts.
- Posting to any channel whose terms forbid bots, or automating a forum login.
- Paid API tiers.
- Posts after the air date, or for anything other than the trail.
- Naming any individual or organisation in a post.

## Notes

- Use the official `@atproto/api` client. Check its current docs (Context7) for creating a post with an external link card (`app.bsky.embed.external`) and uploading the card's image blob.
- Release instants are London midnight (`stepPublishedAt`). The 08:00 UTC run is after that all December.
- Keep the post copy short and plain; the user reviews it in the PR. Copy is public anyway, but nothing in the repo should say why the trail exists beyond "for the Christmas special".
- `TRAIL_AIR_DATE` overrides the air date on previews (`currentAirDate`). Use it to dry-run the whole schedule on the preview.

## Acceptance criteria

- [ ] **AC1**: The channel check is recorded and only allowed channels are automated.
  - _Verify (code):_ the report opens with the per-channel verdicts and sources; the code posts only to those.
- [ ] **AC2**: The schedule follows the air date.
  - _Verify (unit):_ a Vitest file shows, for the real `AIR_DATE` and for a shifted one, which posts are due at 08:00 and 17:00 on each day from the day before step 1 to the day after the air date.
- [ ] **AC3**: A second run posts nothing new.
  - _Verify (unit):_ with the Bluesky client mocked to return an already-posted step, the function posts nothing and sends no second owner email.
- [ ] **AC4**: The existing crons are unaffected by a failure.
  - _Verify (unit):_ with the posting function throwing, the digest and streak-nudge routes still pass their own tests and return 200.
- [ ] **AC5**: The whole schedule dry-runs on the preview.
  - _Verify (deploy):_ with `TRAIL_AIR_DATE` set on the preview so step 1 is today, call the cron route through `vercel curl`. Runtime logs show the dry-run post and owner email, and nothing is sent.
- [ ] **AC6**: Posts carry the preview card and the tagged link, and say "unofficial".
  - _Verify (cli):_ the `scripts/dev/` command prints every post, and each one contains `/go/` and "unofficial".
- [ ] **AC7** (human, after merge): the account exists and the secret is set.
  - _Verify (deploy):_ `vercel env ls --project ludwig` lists the app-password variable for production (name only). The user confirms the account and bio.
- [ ] **AC8**: Gates and the PLAN §5.3 definition of done pass.
  - _Verify (cli):_ `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
