import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Credit, GridPaper } from "@/components/brand";
import { REPO_URL } from "@/config/about";
import { fanSiteDescription } from "@/config/site";
import { Preview as GearsPreview } from "@/puzzles/gears/preview";
import { payloadSchema as gearsPayload } from "@/puzzles/gears/schema";
import { Preview as ReverseChessPreview } from "@/puzzles/reverse-chess/preview";
import { payloadSchema as reverseChessPayload } from "@/puzzles/reverse-chess/schema";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { Preview as SudokuPreview } from "@/puzzles/sudoku/preview";
import { payloadSchema as sudokuPayload } from "@/puzzles/sudoku/schema";

export const metadata: Metadata = {
  title: "How it's made",
  description: fanSiteDescription(
    "How every puzzle here is proved to have exactly one answer: the retrograde search behind Reverse Chess, the gear search, the grid solvers, and the exceptions.",
  ),
  alternates: { canonical: "/about/how-its-made" },
};

const link = "underline underline-offset-4";
const headingClass =
  "border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase";
const subheadingClass =
  "font-display text-lg font-bold tracking-[0.04em] uppercase";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={headingClass}>{title}</h2>
      {children}
    </section>
  );
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col items-center gap-2 py-2">
      <div aria-hidden="true" className="paper-sheet aspect-4/3 w-56 p-2">
        {children}
      </div>
      <figcaption className="text-center text-sm">{caption}</figcaption>
    </figure>
  );
}

export default function HowItsMadePage() {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-10 px-4 py-12 sm:px-8">
        <Credit level={1} top="One answer, proved" bottom="How it's made" />
        <p>
          Nearly every puzzle on this site has exactly one answer, and for most
          of them a program proves it. I wrote that program alongside the
          puzzles, and this page explains what it does for each kind of puzzle,
          where a machine can&apos;t prove anything and I check by hand
          instead, and how the two puzzles from the show became puzzles you can
          actually finish.
        </p>

        <Section title="What one answer means">
          <p>
            Each puzzle is a file in the code, holding the puzzle and, for most
            types, the answer I intended. A script, <code>puzzles:verify</code>,
            reads every file and solves the puzzle again from scratch. It
            doesn&apos;t need every solution; it only needs to know whether
            there is a second one, so most solvers count to two and stop. The
            file passes when the count is exactly one and, where I stored an
            answer, the solver&apos;s answer is mine. None, two, or a different
            one, and the check fails and names the file.
          </p>
          <p>
            The check runs on every change to the puzzles, so a puzzle with two
            answers can&apos;t slip in by accident.
          </p>
        </Section>

        <Section title="Grids: sudoku, kakuro and the rest">
          <Figure caption="A sudoku as the shelves draw it: only the givens.">
            <SudokuPreview payload={sudokuPayload.parse(samplePayloads.sudoku)} />
          </Figure>
          <p>
            Sudoku (classic, jigsaw, rainbow, killer and XV), futoshiki, star
            battle, troix, circle9, nonogram, fillomino, norinori, kakuro,
            reflections and the railroad each have their own exact solver.
            Given the clues alone, it searches for completions and gives up
            after the second.
          </p>
          <p>
            Most of these grids are generated. A generator starts from a
            finished grid, works back to a set of clues that the solver says
            have one answer, and keeps the puzzle only if a grader for that type can
            solve it by forced deductions alone, with no guessing. The hardest
            deduction it needed sets the difficulty. The file records the
            generator, its version and the seed, and the verifier rebuilds the
            puzzle from them and fails if a single cell differs. Daily grids
            have no file, so the verifier rebuilds each one from its date and
            compares it with what the site serves.
          </p>
          <p>
            Fillomino is the awkward one: an exact search on a sparse 10×10
            grid can take minutes. Every step the grader takes is forced, so a
            grader that fills the whole grid has already proved there is only
            one answer, and the verifier accepts that proof (falling back to
            the search when the grader stalls).
          </p>
        </Section>

        <Section title="Reverse Chess">
          <Figure caption="A Reverse Chess position, before any move is taken back.">
            <ReverseChessPreview
              payload={reverseChessPayload.parse(samplePayloads["reverse-chess"])}
            />
          </Figure>
          <p>
            In <strong>The Last Move</strong> you see a position and work out
            the move that made it. The verifier lists every move the side that
            just moved could have made into this position: every piece moved
            back to every square it could have come from, with every piece it
            might have captured put back, plus promotions undone, en passant
            and castling. For each one it builds the earlier position and
            throws it out if it is illegal: if, in that earlier position, the
            side not on move is in check, if a side has more than eight pawns
            or a pawn on its back rank, or if the extra pieces need more
            promotions than the missing pawns could have made (bishop colours
            included). Then it plays the
            move forward with chess.js and checks it lands on the position
            shown. Exactly one move may survive.
          </p>
          <p>
            <strong>Unwind</strong> asks for several moves back, to a stated
            moment such as &ldquo;before the bishop was captured&rdquo;. The
            verifier walks every chain of that many take-backs and counts the
            ones that end at that moment. It prunes a branch only when a lower
            bound proves the goal can&apos;t be reached in the moves left, so
            the count stays exact. Again, exactly one chain, and it must be
            mine.
          </p>
          <p>
            The <strong>Proof Game</strong> goes all the way back to the
            starting position. Searching backwards from the middle of a game
            doesn&apos;t finish, so this one searches forwards from the start,
            over games of exactly the right length (the move number and side to
            move fix it), and needs exactly one game to reach the position.
            Games with the same moves in a different order count as different
            games. If the search passes five million positions it gives up, and
            the check fails.
          </p>
          <p>
            One thing the verifier doesn&apos;t do is prove that a Last Move or
            Unwind position could arise in a real game from the start. That is
            a much harder search, so every one of those positions is checked by
            hand and the script prints a reminder for each. Many of the Last
            Move positions come straight from games in the Lichess open
            database, so they did arise.
          </p>
        </Section>

        <Section title="The Gear Puzzle">
          <Figure caption="A gear diagram: the dancers on the floor, with dashed lines where they mesh.">
            <GearsPreview payload={gearsPayload.parse(samplePayloads.gears)} />
          </Figure>
          <p>
            All the gear arithmetic is in whole teeth and floor slots, so
            nothing is rounded. A diagram has up to eleven gears of 8, 12 or 16
            teeth. Turning the crank by one tooth turns every gear by one
            tooth, so after as many teeth as the lowest common multiple of the
            gears (48 at most) the whole diagram is back where it started.
            That leaves at most 48 crank settings times eight convergences:
            384 cases. The verifier tries every one, counts the gears that face
            the victim, and needs exactly one case where only one gear does.
            That gear is the killer.
          </p>
          <p>
            <strong>Fix the Diagram</strong> is printed with no answer at all,
            which the verifier checks first. Then it tries every way of
            swapping the starting places of one or two pairs of gears (as many
            as the puzzle allows), and needs exactly one of those repairs to
            give a diagram with exactly one answer. The daily diagrams are
            generated and stored, and the verifier solves each again from the
            database.
          </p>
        </Section>

        <Section title="Logic, chess and the case files">
          <p>
            Knights and knaves tries every way of making each character a
            knight or a knave. The logic grid searches every matching; in the
            version with a lying clue, dropping the false clue must leave
            exactly my answer, and dropping any true one must leave none or
            several, so the liar can be found. The chess problems (mate in one
            or two) store no answer: chess.js solves each position, which needs
            exactly one first move that mates against every defence and no
            quicker mate. The Rota, the swap puzzle from the building site,
            finds the shortest swap sequences that obey every clue with a
            breadth-first search and needs exactly one.
          </p>
        </Section>

        <Section title="Words, ciphers and the rest">
          <p>
            In the ciphers (Caesar, keyword, pictogram and book cipher) and the
            acrostic, the answer is the hidden message, and the key fixes it, so
            there is only one. The verifier checks that the message is long
            enough to resist guessing and, in the pictogram cipher, that every
            symbol can be worked out from the ones you are given by reading
            words. The word wheel&apos;s nine-letter word must be the only one
            its letters make. Each word in a word search sits in the grid
            exactly once. The CCTV maze needs exactly one shortest path the
            cameras can&apos;t see, and the station&apos;s gear puzzle has its
            own solver that needs exactly one placement. Spot the difference
            compares the two pictures block by block: every change must sit inside
            a marked difference, and every marked difference must hold one.
          </p>
          <p>
            An <strong>anagram</strong> is checked against a word list: if its
            letters spell another word, the hint has to rule that word out
            (&ldquo;not &hellip;&rdquo;) or the check fails.
          </p>
        </Section>

        <Section title="Where a person checks instead">
          <p>
            A few types can&apos;t be proved by a machine, and I&apos;d rather
            say so. The <strong>word ladder</strong> is the one deliberate
            exception: any ladder of the right length made of real words is
            accepted, and the verifier only checks that my own ladder is valid.
            Some anagram answers are longer than any word in the list, so
            nothing can be ruled out for them; the verifier names them and I
            check those myself. For <strong>odd one out</strong> the file must carry a note in my
            words on why no other item is odd, and for{" "}
            <strong>napkin maths</strong> it must carry the full working; the
            verifier checks they are there, and I check that they hold.
            Crossword clues are read by people too: the verifier checks the
            grid against its standard, that every run has exactly one clue and
            that no clue contains its own answer, but whether a cryptic clue
            could point anywhere else is a judgement.
          </p>
        </Section>

        <Section title="The two puzzles from the show">
          <h3 className={subheadingClass}>Reverse Chess (series 1, episode 4)</h3>
          <p>
            In the episode John deduces his nephew&apos;s last move,
            &ldquo;knight to queen one&rdquo;, in old descriptive notation,
            then unwinds a chain of swaps on a building site&apos;s work zones
            back to the first one, which the killer insisted on. The board on
            screen was reportedly not a legal position, so the puzzles here are
            all written for the site or taken from real games, and checked as
            above. A toggle switches the move list to descriptive notation. The
            building site became the Rota: an 8×8 grid of work zones, workers instead of
            pieces, and clues instead of chess rules.
          </p>
          <h3 className={subheadingClass}>The Gear Puzzle (series 2, episode 2)</h3>
          <p>
            The wedding invitation&apos;s dance diagram never comes with exact
            rules, so I wrote some that keep everything the episode says. Eight
            times, each dancer moves in to the centre while turning, then out to
            the opposite side, one place further round, turning back the other
            way. The crank sets where every gear starts, and you find the one
            convergence where everyone looks away from the victim except the
            killer. In the episode the diagram as drawn has no solution until a
            couple of starting positions are moved; Fix the Diagram is that
            twist, with the moves limited to swaps of starting places, and only
            one repair works.
          </p>
        </Section>

        <Section title="The stack">
          <p>
            Next.js and React in TypeScript, on Vercel, with PostgreSQL on Neon
            through Drizzle. chess.js handles the chess rules; everything else,
            from the retrograde search to the gear engine and the grid solvers,
            is plain TypeScript with no framework code in it, so the verifier
            and the code that checks your answers share the same engines.
            Puzzles live in the repository as code, so every one is reviewed
            like code. The whole thing is{" "}
            <a href={REPO_URL} className={link}>
              public on GitHub
            </a>
            .
          </p>
          <p>
            Back to{" "}
            <Link href="/about" className={link}>
              About
            </Link>
            .
          </p>
        </Section>
      </main>
    </GridPaper>
  );
}
