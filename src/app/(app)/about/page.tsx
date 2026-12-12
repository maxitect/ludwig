import type { Metadata } from "next";
import { fanSiteDescription } from "@/config/site";
import Link from "next/link";
import { Credit, GridPaper } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  BLOG_URL,
  CONTACT_EMAIL,
  GITHUB_URL,
  LINKEDIN_URL,
  REPO_URL,
  TANDEM_URL,
} from "@/config/about";
import { scenes } from "@/puzzles/spot-difference/scenes";

export const metadata: Metadata = {
  title: "About",
  description: fanSiteDescription(
    "About this puzzle site: who made it, why it exists, how to get in touch, and the credits.",
  ),
  alternates: { canonical: "/about" },
};

const link = "underline underline-offset-4";
const headingClass =
  "border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase";

export default function AboutPage() {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-10 px-4 py-12 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Credit level={1} top="The person behind it" bottom="About" />
          <Button asChild variant="secondary">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ludwig on GitHub"
            >
              GitHub
            </a>
          </Button>
        </div>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>Who I am</h2>
          <p>
            I&apos;m Max (Maxime Downe, maxitect online). I started out as an
            architect and computational designer, then moved into software,
            and I now work as a full-stack developer and AI engineer. I
            co-founded{" "}
            <a href={TANDEM_URL} className={link}>
              Tandem Creative Dev
            </a>
            , where we build for charities, government, founders and learning
            institutions, and I am currently on an AI and machine learning
            course with Founders and Coders.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>Why this site</h2>
          <p>
            I watched <em>Ludwig</em> and two of its puzzles stuck with me:
            Reverse Chess (series one, episode four) and the Gear Puzzle (series
            two, episode two). I wanted to sit down and solve them myself, so I
            built somewhere to do it.
          </p>
          <p>
            I like puzzles, and I like staying with a hard problem until it
            gives.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>What&apos;s here</h2>
          <ul className="flex flex-col gap-2">
            <li>
              <Link href="/reverse-chess" className={link}>
                Reverse Chess
              </Link>
              : start from the position on the board and work out the moves
              that produced it.
            </li>
            <li>
              <Link href="/gears" className={link}>
                The Gear Puzzle
              </Link>
              : find the turn at which every dancer but one looks away from
              the victim, and name the one who doesn&apos;t.
            </li>
            <li>
              <Link href="/puzzles" className={link}>
                The library
              </Link>
              : word, logic, spatial and cipher puzzles to keep you going
              between the two.
            </li>
            <li>
              <Link href="/about/how-its-made" className={link}>
                How it&apos;s made
              </Link>
              : how each puzzle here is checked for exactly one answer, and
              where I check by hand.
            </li>
          </ul>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>Get in touch</h2>
          <p>
            Email me at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>
            . My blog,{" "}
            <a href={BLOG_URL} className={link}>
              maxitect.blog
            </a>
            , covers AI systems, AI-assisted development and web practice. I am
            also on{" "}
            <a href={GITHUB_URL} className={link}>
              GitHub
            </a>{" "}
            and{" "}
            <a href={LINKEDIN_URL} className={link}>
              LinkedIn
            </a>
            .
          </p>
        </section>
        <section id="privacy" className="flex scroll-mt-4 flex-col gap-3">
          <h2 className={headingClass}>Privacy and cookies</h2>
          <p>
            Page views are counted with Vercel Web Analytics and page loads
            are timed with Vercel Speed Insights: which pages are opened,
            roughly where from, and how fast they load. Neither sets cookies
            or identifies you.
          </p>
          <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            Play events, without a cookie
          </h3>
          <p>
            To see which puzzles people play and finish, the site records a
            small event when a puzzle is started, solved, helped by a hint or
            shared, and when a visit arrives through a tagged link. Each event
            holds the kind, the puzzle, the time, your country, whether you
            are on a phone, tablet or computer, whether you are signed in, and
            the tag of the link. It holds no IP address, no user agent and
            nothing that identifies you, and it stores nothing on your device.
            Events are kept, so the site can show how it is used over any
            period. Unless you accepted the cookie below, they hold nothing
            that ties them to you.
          </p>
          <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            Signed-in accounts
          </h3>
          <p>
            For signed-in accounts we keep what you play and solve, so you can
            follow your progress, and it also shows us how the site is used. It
            stays until you ask us to delete it: email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            One cookie, only if you accept
          </h3>
          <p>
            If you press Accept on the cookie notice, the site sets a cookie,{" "}
            <code>ludwig_vid</code>, holding a random number. It lets us tie
            the link you arrived by to the puzzles you then start and solve,
            so we can tell which posts and links bring people who play. It is
            never linked to an account, never sent to anyone else, and
            expires after 13 months, when its records are deleted. We keep a
            record of your choice, the notice version and the time, as proof
            of consent.
          </p>
          <p>
            Your choice is itself kept in a cookie, <code>ludwig_consent</code>,
            which the site needs in order to remember it and which lasts a
            year. Pressing Reject sets no other cookie, and the site works the
            same either way.
          </p>
          <p>
            To turn away floods of requests, the site also keeps a short-lived
            keyed hash of your IP address. It is never the address itself, and it
            cannot be turned back into it.
          </p>
          <p>
            You can change your mind at any time with Cookie settings in the
            footer. Pressing Reject there deletes the cookie at once, stops
            events being tied to you, and detaches your earlier events from
            it. Forget me also deletes every event tied to you and the record
            of your consent. To ask about any of this, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className={headingClass}>Emails</h2>
          <p>
            Two opt-in emails, off until you tick them in Settings, go to
            signed-in players: a digest of new puzzles in your favourite types
            and a nudge before a streak ends. Either stops with the link in
            the email.
          </p>
          <p>
            The Snowed-In Case reminder needs no account. If you give your
            address for it, we keep that address, when you asked and when you
            confirmed, and use it for one email on the day the first clue
            opens. Unconfirmed addresses are deleted after 7 days, and every
            address 14 days after the special airs, or at once from the link in
            either email. It is never added to any other list.
          </p>
        </section>
        <section className="flex flex-col gap-3 text-sm">
          <h2 className={headingClass}>Credits</h2>
          <p>
            Unofficial fan site, not affiliated with the BBC. <em>Ludwig</em>{" "}
            belongs to the BBC and Big Talk.
          </p>
          <p>
            Chess pieces by Colin M.L. Burnett (cburnett), licensed{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              className={link}
            >
              CC BY-SA 3.0
            </a>
            , via{" "}
            <a
              href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces"
              className={link}
            >
              Wikimedia Commons
            </a>
            , modified.
          </p>
          <p>
            The daily chess problems are positions from the{" "}
            <a href="https://database.lichess.org/#puzzles" className={link}>
              Lichess puzzle database
            </a>
            , released under CC0, converted and checked for a single solution
            here.
          </p>
          <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            Picture credits
          </h3>
          <p>
            The engravings in Spot the Difference are in the public domain,
            scanned by the Internet Archive, the Metropolitan Museum of Art and
            the Yale Center for British Art, and edited here.
          </p>
          <ul className="flex flex-col gap-1">
            {Object.entries(scenes).map(([key, { credit, sourceUrl }]) => (
              <li key={key}>
                {credit.artist}, <em>{credit.work}</em>, {credit.year}.{" "}
                <a href={sourceUrl} className={link}>
                  Source
                </a>
              </li>
            ))}
          </ul>
          <p>
            <a
              href="https://fonts.google.com/?query=Josefin+Sans+Jost+Dancing+Script+Barlow+Caveat+JetBrains+Mono"
              className={link}
            >
              Font credits
            </a>
            : Josefin Sans, Jost, Dancing Script, Barlow Semi Condensed, Caveat
            Brush and JetBrains Mono, under the SIL Open Font License.
          </p>
        </section>
      </main>
    </GridPaper>
  );
}
