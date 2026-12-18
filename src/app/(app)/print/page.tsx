import type { Metadata } from "next";
import { Credit } from "@/components/brand";
import { PrintButton } from "@/components/print/print-button";
import { PrintSheet } from "@/components/print/print-sheet";
import { Badge } from "@/components/ui/badge";
import { fanSiteDescription, SITE_URL } from "@/config/site";
import { getThisWeeksPrintPack } from "@/lib/data/print-pack";
import { getPuzzleForPlay } from "@/lib/data/puzzles";

export const metadata: Metadata = {
  title: "Free printable puzzles",
  description: fanSiteDescription(
    "Free printable puzzles: a new pack of sudoku, crosswords, word games and more every week, to print and solve on paper.",
  ),
  alternates: { canonical: "/print" },
};

function formatWeek(weekStart: string) {
  return new Date(`${weekStart}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function PrintPage() {
  const { weekStart, puzzles } = await getThisWeeksPrintPack();
  const plays = await Promise.all(
    puzzles.map(({ typeKey, slug }) => getPuzzleForPlay(typeKey, slug)),
  );
  const week = formatWeek(weekStart);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12 sm:px-8 print:m-0 print:block print:max-w-none print:p-0">
      <div className="flex flex-col gap-8 print:hidden">
        <Credit level={1} top="Print and solve" bottom="This week's pack" />
        <p>
          Free printable puzzles from an unofficial fan site for the BBC drama
          Ludwig. A new pack every week: print it, solve it on paper, then check
          your answers on the site. The address to check each one is at the foot
          of its page.
        </p>
        <section aria-labelledby="pack" className="flex flex-col gap-3">
          <h2
            id="pack"
            className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
          >
            Week of {week}
          </h2>
          {puzzles.length > 0 ? (
            <ol className="flex flex-col">
              {puzzles.map(({ id, title, typeName, difficulty }) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-4 border-b-2 border-border py-2"
                >
                  <span className="font-display text-lg font-semibold tracking-[0.04em] uppercase">
                    {title}
                    <span className="ml-3 text-sm font-light">{typeName}</span>
                  </span>
                  <Badge variant="difficulty" level={difficulty} />
                </li>
              ))}
            </ol>
          ) : (
            <p>No puzzles are ready to print yet. Check back soon.</p>
          )}
        </section>
        {puzzles.length > 0 && (
          <div>
            <PrintButton />
          </div>
        )}
      </div>
      {puzzles.length > 0 && (
        <section
          data-print-cover
          className="hidden flex-col gap-6 print:flex"
        >
          <p className="font-display text-sm tracking-[0.04em] uppercase">Week of {week}</p>
          <p className="font-display text-5xl font-bold tracking-[0.04em] uppercase">
            Ludwig puzzles: this week&apos;s print pack
          </p>
          <ol className="flex flex-col gap-1">
            {puzzles.map(({ id, title, typeName, difficulty }, index) => (
              <li key={id}>
                {index + 1}. {title} ({typeName}, difficulty {difficulty} of 5)
              </li>
            ))}
          </ol>
          <p>
            Solve each puzzle on paper. The address at the foot of every page
            checks your answer on {SITE_URL.replace("https://", "")}.
          </p>
          <p>Unofficial fan site for the BBC drama Ludwig.</p>
        </section>
      )}
      {puzzles.map(({ id, typeKey, slug, title, typeName, difficulty }, index) => {
        const play = plays[index];
        return play ? (
          <PrintSheet
            key={id}
            typeKey={typeKey}
            slug={slug}
            typeName={typeName}
            difficulty={difficulty}
            title={title}
            payload={play.payload}
          />
        ) : null;
      })}
    </main>
  );
}
