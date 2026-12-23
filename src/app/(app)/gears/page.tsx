import type { Metadata } from "next";
import { fanSiteDescription } from "@/config/site";
import Link from "next/link";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Credit, Walker } from "@/components/brand";
import { SolvedBadge, type SolvedIds } from "@/components/puzzle/solved-badge";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { PuzzleCard } from "@/components/puzzle/puzzle-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import {
  getDailyDiagram,
  getGearsCatalogue,
  getGearTrainCatalogue,
} from "@/lib/data/gears";
import { getShellDay } from "@/lib/data/london-day";
import { londonDate } from "@/utils/london-time";
import { rulesFor } from "@/puzzles/rules";
import { DecorativeGears } from "./decorative-gears";
import "./hub.css";

export const metadata: Metadata = {
  title: "The Gear Puzzle",
  description: fanSiteDescription(
    "The Gear Puzzle from series 2, episode 2: these gears rotate and move in and out. Find the killer gear.",
  ),
  alternates: { canonical: "/gears" },
};

type Catalogue = Awaited<ReturnType<typeof getGearsCatalogue>>;
type Entry = Omit<Catalogue["diagrams"][number], "fix">;

const headingClass =
  "border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase";

const linkClass =
  "flex items-center justify-between gap-4 max-sm:gap-2.5 py-3 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const gearHref = (slug: string) => `/puzzles/gears/${slug}`;
const trainHref = (slug: string) => `/puzzles/gear-train/${slug}`;

/** The solve page's own rules, so the hub and the puzzle say the same thing. */
const GEAR_RULES = rulesFor("gears", { maxAdjustments: 0 })!;
const HOW_IT_WORKS = [GEAR_RULES.line, ...GEAR_RULES.more!];

const FIX_HOW_IT_WORKS = [
  "As printed, the diagram has no moment where exactly one dancer sees the victim.",
  "Where a gear starts decides which way it must face to see. Tap two gears to swap their starting places, up to the number of adjustments allowed.",
  "The right swaps leave exactly one crank number and convergence at which one dancer sees the victim. If you find a second, undo a swap and try another.",
];

const TRAIN_HOW_IT_WORKS = [
  "The driver turns clockwise. The target has to turn the way its arrow shows.",
  "Place cogs from the tray on free pegs. Cogs mesh when their rims touch, and neighbours turn opposite ways.",
  "Cogs can\u2019t overlap each other or a bolt. A loop with an odd number of cogs jams the train.",
  "Every cog you place must be needed. Only one set of cogs works.",
];

export default async function GearsPage() {
  const shellDay = await getShellDay();
  const [{ diagrams, fixes }, trains] = await Promise.all([
    getGearsCatalogue(),
    getGearTrainCatalogue(shellDay),
  ]);
  const solved = getSolvedPuzzleIds(
    [...diagrams, ...fixes, ...trains].map(({ id }) => id),
  );

  return (
    <main className="relative mx-auto flex max-w-5xl flex-col gap-10 overflow-x-clip px-4 py-12 sm:px-8">
      <DecorativeGears />
      <header className="relative flex flex-col gap-2">
        <Credit level={1} top="The" bottom="Gear Puzzle" />
        <p className="text-sm text-muted-foreground italic">
          <a
            href="#show-quote"
            className="underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            (definitely not &ldquo;Slidey Circles&rdquo;)
          </a>
        </p>
      </header>
      <Card className="relative max-w-2xl">
        <CardContent>
          <blockquote id="show-quote" className="flex flex-col gap-2">
            <p className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
              &ldquo;Gears usually just rotate, but these rotate AND move in and
              out.&rdquo;
            </p>
            <footer className="text-sm text-muted-foreground">John, Ludwig</footer>
          </blockquote>
        </CardContent>
      </Card>
      <section
        aria-labelledby="how-it-works"
        className="relative flex max-w-2xl flex-col gap-4"
      >
        <h2 id="how-it-works" className={headingClass}>
          How it works
        </h2>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          Fix the Diagram
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {FIX_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          Classic Gear Train
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {TRAIN_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="today" className="relative flex flex-col gap-4">
        <h2 id="today" className={headingClass}>
          Today&rsquo;s diagram
        </h2>
        <Suspense fallback={<Walker />}>
          <TodaysDiagram />
        </Suspense>
      </section>
      <DiagramSections diagrams={diagrams} fixes={fixes} solved={solved} />
      <TrainSection trains={trains} solved={solved} shellDay={shellDay} />
    </main>
  );
}

async function TodaysDiagram() {
  await connection();
  const puzzle = await getDailyDiagram(londonDate(new Date()));
  if (!puzzle) {
    return (
      <div className="flex max-w-2xl flex-col items-start gap-3">
        <Walker aria-label="No diagram yet" />
        <p>Today&rsquo;s diagram hasn&rsquo;t been drawn yet. Check back soon.</p>
      </div>
    );
  }
  const solved = getSolvedPuzzleIds([puzzle.id]);
  return (
    <PuzzleCard
      href={gearHref(puzzle.slug)}
      typeKey="gears"
      puzzleId={puzzle.id}
      title={puzzle.title}
      typeName="The Gear Puzzle"
      difficulty={puzzle.difficulty}
      className="max-w-md"
      solved={
        <Suspense fallback={null}>
          <SolvedBadge puzzleId={puzzle.id} solved={solved} />
        </Suspense>
      }
    />
  );
}

function DiagramSections({
  diagrams,
  fixes,
  solved,
}: Catalogue & { solved: SolvedIds }) {
  const levels = [...new Set(diagrams.map(({ difficulty }) => difficulty))];
  return (
    <>
      <section
        aria-labelledby="diagrams"
        className="relative flex flex-col gap-4"
      >
        <h2 id="diagrams" className={headingClass}>
          Diagrams
        </h2>
        {diagrams.length === 0 ? (
          <p>No diagrams have been published yet.</p>
        ) : (
          levels.map((level) => (
            <div key={level} className="flex flex-col gap-1">
              <h3 className="flex items-center gap-3 font-display text-lg font-bold tracking-[0.04em] uppercase">
                Difficulty
                <Badge variant="difficulty" level={level} />
              </h3>
              <EntryList
                entries={diagrams.filter(({ difficulty }) => difficulty === level)}
                solved={solved}
                showDifficulty={false}
              />
            </div>
          ))
        )}
      </section>
      <section aria-labelledby="fix" className="relative flex flex-col gap-4">
        <h2 id="fix" className={headingClass}>
          Fix the Diagram
        </h2>
        <p className="text-sm text-muted-foreground">
          The diagram is nearly right. Swap gears between slots to repair it.
        </p>
        {fixes.length === 0 ? (
          <p>No repairs have been published yet.</p>
        ) : (
          <EntryList entries={fixes} solved={solved} />
        )}
      </section>
    </>
  );
}

/**
 * The trains released since the prerendered page's day, for a page that has outlived London midnight. Only those are
 * streamed, after the list, so no train is sent twice.
 */
async function NewTrains({ shellDay }: { shellDay: string }) {
  await connection();
  const today = londonDate(new Date());
  if (today === shellDay) return null;
  const [shell, now] = await Promise.all([
    getGearTrainCatalogue(shellDay),
    getGearTrainCatalogue(today),
  ]);
  const listed = new Set(shell.map(({ id }) => id));
  const added = now.filter(({ id }) => !listed.has(id));
  const solved = getSolvedPuzzleIds(added.map(({ id }) => id));
  return added.map((puzzle) => (
    <EntryItem
      key={puzzle.id}
      puzzle={puzzle}
      solved={solved}
      href={trainHref}
      typeKey="gear-train"
    />
  ));
}

function TrainSection({
  trains,
  solved,
  shellDay,
}: {
  trains: Entry[];
  solved: SolvedIds;
  shellDay: string;
}) {
  return (
    <section aria-labelledby="train" className="relative flex flex-col gap-4">
      <div className="flex flex-col gap-1 border-b-2 border-border pb-1">
        <Credit
          id="train"
          level={2}
          top="Mode B"
          bottom="Classic Gear Train"
          className="[&>span:last-child]:text-3xl"
        />
        <p className="text-sm text-muted-foreground">
          The gear puzzle the detectives play at the station. Place cogs on the
          pegboard until the driver turns the target the right way.
        </p>
      </div>
      <Link
        href="/puzzles/gear-train"
        className="flex items-center justify-between gap-4 border-2 border-border p-4 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="font-display text-lg font-semibold tracking-[0.04em] uppercase">
          Play Classic Gear Train
        </span>
        <ArrowRight aria-hidden="true" />
      </Link>
      <EntryList
        entries={trains}
        solved={solved}
        href={trainHref}
        typeKey="gear-train"
      >
        <Suspense fallback={null}>
          <NewTrains shellDay={shellDay} />
        </Suspense>
      </EntryList>
    </section>
  );
}

type EntryProps = {
  solved: SolvedIds;
  href?: (slug: string) => string;
  typeKey?: string;
  showDifficulty?: boolean;
};

function EntryList({
  entries,
  children,
  ...item
}: EntryProps & { entries: Entry[]; children?: ReactNode }) {
  return (
    <ul className="flex flex-col">
      {entries.map((puzzle) => (
        <EntryItem key={puzzle.id} puzzle={puzzle} {...item} />
      ))}
      {children}
    </ul>
  );
}

function EntryItem({
  puzzle,
  solved,
  href = gearHref,
  typeKey = "gears",
  showDifficulty = true,
}: EntryProps & { puzzle: Entry }) {
  return (
    <li className="border-b-2 border-border">
      <Link href={href(puzzle.slug)} prefetch={false} className={linkClass}>
        <PuzzleThumbnail typeKey={typeKey} puzzleId={puzzle.id} />
        <span className="flex min-w-0 flex-1 flex-col gap-1 sm:contents">
          <span className="mr-auto font-display text-lg font-semibold tracking-[0.04em] uppercase">
            {puzzle.title}
          </span>
          <span className="flex min-h-6 flex-wrap items-center gap-1 sm:min-h-0 sm:flex-nowrap sm:gap-3">
            <Suspense fallback={null}>
              <SolvedBadge puzzleId={puzzle.id} solved={solved} />
            </Suspense>
            {showDifficulty && (
              <Badge variant="difficulty" level={puzzle.difficulty} />
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
