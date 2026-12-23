import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { z } from "zod";
import { Credit, Walker } from "@/components/brand";
import { BackLink } from "@/components/shell/back-link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CompleteBadge,
  SolvedBadge,
} from "@/components/puzzle/solved-badge";
import { cardCastClass } from "@/components/puzzle/puzzle-card";
import { FEEDBACK_PATH } from "@/config/feedback";
import { TERM_PAGES } from "@/config/search-terms";
import { typeSnippet } from "@/config/site";
import { cn } from "@/utils/cn";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { FavouriteSlot } from "@/components/puzzle/favourite-slot";
import { VisitSlot } from "@/components/puzzle/visit-slot";
import { getFavouriteTypeKeys } from "@/lib/data/favourites";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getTypeCatalogue, getTypeStaticParams } from "@/lib/data/catalogue";
import { getShellDay } from "@/lib/data/london-day";
import { londonDate } from "@/utils/london-time";

const DIFFICULTIES = [1, 2, 3, 4, 5];

const EPIGRAPHS: Readonly<Record<string, { quote: string; source: string }>> = {
  "word-search": {
    quote: "Don't let him fob me off with a word search.",
    source: "Ludwig, series 2, episode 3",
  },
};

const difficultySchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(5)
  .optional()
  .catch(undefined);

type TypeCatalogue = NonNullable<Awaited<ReturnType<typeof getTypeCatalogue>>>;

/**
 * The type's catalogue by the clock, for what changes with the day, as the prerendered page can outlive London
 * midnight. On the page's own day this is the read it was built from, without a query.
 */
const getTypeCatalogueNow = cache(async (typeKey: string) => {
  await connection();
  const catalogue = await getTypeCatalogue(typeKey, londonDate(new Date()));
  if (!catalogue) notFound();
  return { ...catalogue, solved: getSolvedPuzzleIds(catalogue.puzzleIds) };
});

export const generateStaticParams = getTypeStaticParams;

/** Unknown params must 404 with a real status, so the page resolves them before streaming. */
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/puzzles/[type]">): Promise<Metadata> {
  const catalogue = await getTypeCatalogue((await params).type, await getShellDay());
  if (!catalogue) return {};
  return {
    ...typeSnippet(
      catalogue.type.name,
      catalogue.type.description,
      catalogue.type.key in TERM_PAGES,
    ),
    alternates: { canonical: `/puzzles/${catalogue.type.key}` },
  };
}

export default async function TypePage({
  params,
  searchParams,
}: PageProps<"/puzzles/[type]">) {
  const { type: typeKey } = await params;
  const catalogue = await getTypeCatalogue(typeKey, await getShellDay());
  if (!catalogue) notFound();
  const { type, volumes } = catalogue;
  const favourites = getFavouriteTypeKeys();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <BackLink href="/puzzles" label="Back to Collection" />
        <Credit
          level={1}
          top={type.category.name}
          bottom={type.name}
          className="max-sm:[&>span:last-child]:text-[min(3rem,12.4vw)]"
        />
        <Suspense fallback={null}>
          <TypeComplete typeKey={type.key} />
        </Suspense>
        <div className="flex flex-wrap items-center gap-3">
          <Suspense fallback={null}>
            <FavouriteSlot
              typeKey={type.key}
              favourites={favourites}
              next={`/puzzles/${type.key}`}
              className="min-w-32"
            />
          </Suspense>
          <Suspense fallback={null}>
            <VisitSlot typeKey={type.key} />
          </Suspense>
        </div>
        <p>{type.description}</p>
        {Object.hasOwn(EPIGRAPHS, type.key) && (
          <figure className="border-l-4 border-ludwig-red pl-4">
            <blockquote className="font-display text-lg uppercase">
              &ldquo;{EPIGRAPHS[type.key].quote}&rdquo;
            </blockquote>
            <figcaption className="text-sm text-muted-foreground">
              {EPIGRAPHS[type.key].source}
            </figcaption>
          </figure>
        )}
      </header>
      <Suspense fallback={<Volumes volumes={volumes} />}>
        <VolumesNow typeKey={type.key} />
      </Suspense>
      <Suspense
        fallback={
          <div className="min-h-[70dvh]">
            <Walker />
          </div>
        }
      >
        <PuzzleList typeKey={type.key} searchParams={searchParams} />
      </Suspense>
      <p>
        <Link
          href={`${FEEDBACK_PATH}?type=${type.key}`}
          prefetch={false}
          className="underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Feedback on {type.name}
        </Link>
      </p>
    </main>
  );
}

async function TypeComplete({ typeKey }: { typeKey: string }) {
  const { puzzleIds, solved } = await getTypeCatalogueNow(typeKey);
  return <CompleteBadge puzzleIds={puzzleIds} solved={solved} className="self-start" />;
}

async function VolumesNow({ typeKey }: { typeKey: string }) {
  const { volumes } = await getTypeCatalogueNow(typeKey);
  return <Volumes volumes={volumes} />;
}

function Volumes({ volumes }: { volumes: TypeCatalogue["volumes"] }) {
  if (volumes.length === 0) return null;
  return (
    <section aria-labelledby="volumes" className="flex flex-col gap-4">
      <h2
        id="volumes"
        className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
      >
        Volumes
      </h2>
      <ul className="grid gap-4 sm:grid-cols-3">
        {volumes.map((volume) => (
          <li key={volume.id}>
            <Card className={cn("h-full", cardCastClass)}>
              <CardHeader>
                <CardTitle>{volume.title}</CardTitle>
              </CardHeader>
              <CardContent>
                {volume.puzzleCount}{" "}
                {volume.puzzleCount === 1 ? "puzzle" : "puzzles"}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SHELF_ORDER = ["mini", "quick", "cryptic"];

async function PuzzleList({
  typeKey,
  searchParams,
}: {
  typeKey: string;
  searchParams: PageProps<"/puzzles/[type]">["searchParams"];
}) {
  const { difficulty: rawDifficulty } = await searchParams;
  const { puzzles, solved } = await getTypeCatalogueNow(typeKey);
  const difficulty = difficultySchema.parse(
    Array.isArray(rawDifficulty) ? rawDifficulty[0] : rawDifficulty,
  );
  const shown = difficulty
    ? puzzles.filter((puzzle) => puzzle.difficulty === difficulty)
    : puzzles;

  const shelves = Map.groupBy(shown, ({ style }) => style);
  const names = [...new Set(puzzles.map(({ style }) => style))].sort(
    (a, b) =>
      SHELF_ORDER.indexOf(a ?? "") - SHELF_ORDER.indexOf(b ?? "") ||
      String(a).localeCompare(String(b)),
  );

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center gap-3">
        {puzzles.length > 0 && (
          <Link
            href={`/play/${typeKey}`}
            prefetch={false}
            className={buttonVariants({ size: "sm" })}
          >
            Play one
          </Link>
        )}
        <nav aria-label="Filter by difficulty" className="flex flex-wrap gap-2">
          {[undefined, ...DIFFICULTIES].map((level) => (
            <Link
              key={level ?? "all"}
              prefetch={false}
              href={
                level ? `/puzzles/${typeKey}?difficulty=${level}` : `/puzzles/${typeKey}`
              }
              aria-current={level === difficulty ? "true" : undefined}
              className={buttonVariants({
                variant: level === difficulty ? "default" : "secondary",
                size: "sm",
              })}
            >
              {level ? `Difficulty ${level}` : "All"}
            </Link>
          ))}
        </nav>
      </div>
      {puzzles.length === 0 && (
        <p>No puzzles of this type have been published yet.</p>
      )}
      {names.map((style) => {
        const id = `shelf-${style ?? "puzzles"}`;
        const shelf = shelves.get(style) ?? [];
        return (
          <section key={id} aria-labelledby={id} className="flex flex-col gap-4">
            <h2
              id={id}
              className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
            >
              {style ?? "Puzzles"}
            </h2>
            {shelf.length === 0 ? (
              <p>No puzzles match this difficulty.</p>
            ) : (
              <ul className="flex flex-col">
                {shelf.map((puzzle) => (
                  <li key={puzzle.slug} className="border-b-2 border-border">
                    <Link
                      href={`/puzzles/${typeKey}/${puzzle.slug}`}
                      prefetch={false}
                      className="flex items-center justify-between gap-4 max-sm:gap-2.5 py-3 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <PuzzleThumbnail typeKey={typeKey} puzzleId={puzzle.id} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:contents">
                        <span className="mr-auto font-display text-lg font-semibold tracking-[0.04em] uppercase">
                          {puzzle.title}
                        </span>
                        {puzzle.dailyDate &&
                          !puzzle.title.includes(puzzle.dailyDate) && (
                            <time
                              dateTime={puzzle.dailyDate}
                              className="shrink-0 text-sm whitespace-nowrap text-muted-foreground"
                            >
                              {puzzle.dailyDate}
                            </time>
                          )}
                        <span className="flex min-h-6 flex-wrap items-center gap-1 sm:min-h-0 sm:flex-nowrap sm:gap-3">
                          {puzzle.isNew && <Badge>New</Badge>}
                          <Suspense fallback={null}>
                            <SolvedBadge puzzleId={puzzle.id} solved={solved} />
                          </Suspense>
                          <Badge variant="difficulty" level={puzzle.difficulty} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
