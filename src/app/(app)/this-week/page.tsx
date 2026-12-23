import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Credit, Walker } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { fanSiteDescription } from "@/config/site";
import { SNOWED_IN_TITLE } from "@/config/trail";
import { getSolvedPuzzleIds, getStartedPuzzleIds } from "@/lib/data/attempts";
import { getThisWeeksPrintPack } from "@/lib/data/print-pack";
import { getWeekReleases } from "@/lib/data/this-week";
import { getWeeklySchedule } from "@/lib/data/weekly";
import { CardGrid, RowList } from "./_components/entries";
import { KeepWeek } from "./_components/keep-week";

export const metadata: Metadata = {
  title: "This Week",
  description: fanSiteDescription(
    "This Week: the week's pair of puzzles, the dailies so far, new puzzles in the Collection and the printable pack.",
  ),
  alternates: { canonical: "/this-week" },
};

function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}

const formatWeek = (weekStart: string) =>
  formatDate(weekStart, { day: "numeric", month: "long", year: "numeric" });

const formatDayName = (date: string) =>
  formatDate(date, { weekday: "long", day: "numeric", month: "long" });

const focusClass =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function ThisWeekPage() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <Credit level={1} top="This" bottom="Week" />
        <p>
          What is out since Monday, with a pair of puzzles picked for every
          week.
        </p>
        <KeepWeek />
      </header>
      <Suspense fallback={<Walker data-footer-pending />}>
        <Releases />
      </Suspense>
    </main>
  );
}

/** Rendered per request: a prerendered page can outlive London midnight and call yesterday's dailies today's. */
async function Releases() {
  await connection();
  const [{ today, weekStart, days, added, trail }, pack] = await Promise.all([
    getWeekReleases(),
    getThisWeeksPrintPack(),
  ]);
  const weeks = await getWeeklySchedule(weekStart);
  const pair = weeks.find((week) => week.weekStart === weekStart)?.puzzles ?? [];
  const previous = weeks.filter((week) => week.weekStart !== weekStart);
  const todays = days.find(({ date }) => date === today)?.puzzles ?? [];
  const earlier = days.filter(({ date }) => date !== today);

  const ids = [
    ...[...days, ...previous].flatMap(({ puzzles }) => puzzles),
    ...pair,
    ...added,
    ...trail,
  ].map(({ id }) => id);
  const marks = {
    solved: getSolvedPuzzleIds(ids),
    started: getStartedPuzzleIds(ids),
  };

  return (
    <>
      {pair.length > 0 && (
        <Section id="pair" title="This week's pair">
          <CardGrid puzzles={pair} marks={marks} />
        </Section>
      )}
      {days.length > 0 && (
        <Section
          id="dailies"
          title={todays.length > 0 ? "Today's dailies" : "This week's dailies"}
        >
          {todays.length > 0 && <CardGrid puzzles={todays} marks={marks} />}
          {earlier.length > 0 && (
            <ul className="flex flex-col">
              {earlier.map(({ date, puzzles }) => (
                <li key={date} className="border-b-2 border-border">
                  <details>
                    <summary
                      className={`cursor-pointer py-3 font-display text-sm font-light tracking-[0.04em] uppercase hover:bg-muted ${focusClass}`}
                    >
                      {formatDayName(date)}
                    </summary>
                    <div className="pb-3">
                      <RowList puzzles={puzzles} marks={marks} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
      {added.length > 0 && (
        <Section id="new" title="New in the Collection">
          <CardGrid puzzles={added} marks={marks} />
        </Section>
      )}
      {trail.length > 0 && (
        <Section id="trail" title={SNOWED_IN_TITLE}>
          <RowList puzzles={trail} marks={marks} />
          <Link
            href="/snowed-in"
            prefetch={false}
            className={buttonVariants({
              variant: "secondary",
              className: "self-start",
            })}
          >
            Open the case
          </Link>
        </Section>
      )}
      {pack.puzzles.length > 0 && (
        <Section id="print" title="The print pack">
          <p>Rather solve on paper? This week&apos;s pack is free to print.</p>
          <Link
            href="/print"
            prefetch={false}
            className={buttonVariants({
              variant: "secondary",
              className: "self-start",
            })}
          >
            Print this week&apos;s pack
          </Link>
        </Section>
      )}
      {previous.length > 0 && (
        <Section id="previous-weeks" title="Previous weeks">
          <ul className="flex flex-col">
            {previous.map((week) => (
              <li
                key={week.weekStart}
                className="flex flex-col gap-1 border-b-2 border-border py-3"
              >
                <h3 className="font-display text-sm font-light tracking-[0.04em] uppercase">
                  Week of {formatWeek(week.weekStart)}
                </h3>
                <RowList puzzles={week.puzzles} marks={marks} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
