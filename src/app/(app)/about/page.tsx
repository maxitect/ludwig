import type { Metadata } from "next";
import { fanSiteDescription } from "@/config/site";
import Link from "next/link";
import { Credit } from "@/components/brand";
import { InstallSteps } from "@/components/shell/install-offer";
import { PrivacyHashRedirect } from "@/components/shell/privacy-hash-redirect";
import { ProsePage } from "@/components/shell/prose-page";
import { Button } from "@/components/ui/button";
import {
  BLOG_URL,
  BLUESKY_URL,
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
    <ProsePage>
        <PrivacyHashRedirect />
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
          <p>
            New to the puzzles in the show?{" "}
            <Link href="/ludwig-puzzles" className={link}>
              What is a Ludwig puzzle?
            </Link>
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
        <section id="install" className="flex scroll-mt-20 flex-col gap-3">
          <h2 className={headingClass}>Install</h2>
          <p>
            Ludwig can be installed like an app: an icon of its own on your
            phone or computer, and the puzzles without the browser&apos;s bars.
          </p>
          <p>
            Puzzles you have opened can be solved without a connection, installed
            or not, and the installed app also fetches this week&apos;s. A check
            waits until you are back online.
          </p>
          <ul className="flex flex-col gap-2">
            <li>
              <strong>Android (Chrome, Edge, Samsung Internet):</strong> press
              Install the app in the menu or at the foot of a page, or choose
              Install app or Add to Home screen in the browser&apos;s menu.
            </li>
            <li>
              <strong>Windows, Mac or Linux (Chrome, Edge):</strong> press
              Install the app at the foot of a page, or the install icon in the
              address bar.
            </li>
            <li>
              <strong>iPhone and iPad (Safari, Chrome, Firefox):</strong>{" "}
              <InstallSteps offer="ios" />
            </li>
            <li>
              <strong>Safari 17 or later on a Mac:</strong>{" "}
              <InstallSteps offer="mac" />
            </li>
            <li>
              <strong>Firefox on Windows:</strong> press the web apps button in
              the address bar. Firefox on a Mac or Linux has no install.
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
          <p>
            This fan site has its own Bluesky account,{" "}
            <a href={BLUESKY_URL} target="_blank" rel="me noopener" className={link}>
              @ludwigpuzzles.com
            </a>
            , which posts the clues of a puzzle trail, such as The Snowed-In Case,
            on the day they open.
          </p>
        </section>
        <section id="privacy" className="flex flex-col gap-3">
          <h2 className={headingClass}>Privacy and cookies</h2>
          <p>
            What the site keeps about you, and how to get a copy or delete it:{" "}
            <Link href="/privacy" className={link}>
              Privacy
            </Link>
            . Every cookie and piece of browser storage it uses:{" "}
            <Link href="/cookies" className={link}>
              Cookies
            </Link>
            .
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
    </ProsePage>
  );
}
