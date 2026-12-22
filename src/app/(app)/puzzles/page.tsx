import type { Metadata } from "next";
import { fanSiteDescription } from "@/config/site";
import Link from "next/link";
import { Suspense } from "react";
import { Credit, Walker } from "@/components/brand";
import {
  CompleteBadge,
  type SolvedIds,
} from "@/components/puzzle/solved-badge";
import { TypeThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { QUICK_PLAY_KINDS } from "@/config/quick-play";
import { FavouriteSlot } from "@/components/puzzle/favourite-slot";
import { getFavouriteTypeKeys } from "@/lib/data/favourites";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getCatalogue } from "@/lib/data/catalogue";
import { cn } from "@/utils/cn";

type CatalogueType = Awaited<
  ReturnType<typeof getCatalogue>
>[number]["types"][number];

export const metadata: Metadata = {
  title: "The Collection",
  description: fanSiteDescription(
    "The Collection: Reverse Chess, gear puzzles, crosswords, sudoku, ciphers and logic puzzles, by category.",
  ),
  alternates: { canonical: "/puzzles" },
};

export default async function PuzzlesPage() {
  const categories = await getCatalogue();
  const hasPuzzles = categories.some(({ types }) =>
    types.some(({ published }) => published > 0),
  );

  const solved = getSolvedPuzzleIds(
    categories.flatMap(({ types }) => types.flatMap(({ puzzleIds }) => puzzleIds)),
  );

  const favourites = getFavouriteTypeKeys();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
      <Credit level={1} top="Pocket puzzles" bottom="The Collection" />
      {hasPuzzles && (
        <section aria-label="Quick play" className="flex flex-col gap-3">
          <p>Start a puzzle you have not solved. We pick.</p>
          <ul className="flex flex-wrap gap-3">
            <li>
              <Link href="/play" prefetch={false} className={buttonVariants()}>
                Play anything
              </Link>
            </li>
            {QUICK_PLAY_KINDS.map(({ key, label }) => (
              <li key={key}>
                <Link
                  href={`/play/${key}`}
                  prefetch={false}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hasPuzzles && (
        <section aria-label="Print" className="flex flex-col items-start gap-3">
          <p>Rather solve on paper? A new pack every week, free to print.</p>
          <Link
            href="/print"
            prefetch={false}
            className={buttonVariants({ variant: "secondary" })}
          >
            Print this week&apos;s pack
          </Link>
        </section>
      )}
      {!hasPuzzles && (
        <div className="flex flex-col items-start gap-3">
          <Walker />
          <p>No puzzles have been published yet. Check back soon.</p>
        </div>
      )}
      {categories.map((category) => (
        <section
          key={category.key}
          id={category.key}
          className="flex scroll-mt-24 flex-col gap-4"
        >
          <h2 className="flex items-center justify-between gap-3 border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase">
            {category.name}
            <Suspense fallback={null}>
              <CompleteBadge
                puzzleIds={category.types.flatMap(({ puzzleIds }) => puzzleIds)}
                solved={solved}
              />
            </Suspense>
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {category.types.map((type) => (
              <li key={type.key} className="relative">
                {type.published > 0 ? (
                  <>
                  <Link
                    href={`/puzzles/${type.key}`}
                    prefetch={false}
                    className="flex h-full flex-col gap-2 border-2 border-border p-4 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <TypeCardBody
                      type={type}
                      status={`${type.published} published`}
                      solved={solved}
                    />
                  </Link>
                  <Suspense fallback={null}>
                    <FavouriteSlot
                      typeKey={type.key}
                      favourites={favourites}
                      next={`/puzzles/${type.key}`}
                      compact
                      className="absolute top-6 right-6 bg-background"
                    />
                  </Suspense>
                  </>
                ) : (
                  <div
                    data-testid="coming-soon"
                    className="flex h-full flex-col gap-2 border-2 border-dashed border-muted-foreground p-4 text-muted-foreground"
                  >
                    <TypeCardBody type={type} status="Coming soon" solved={solved} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

function TypeCardBody({
  type,
  status,
  solved,
}: {
  type: CatalogueType;
  status: string;
  solved: SolvedIds;
}) {
  return (
    <>
      <TypeThumbnail
        typeKey={type.key}
        puzzleId={type.representativeId}
        className="w-full max-w-60 sm:w-full"
      />
      <span className="flex items-end justify-between gap-3 sm:items-center">
        <span className="font-display text-lg font-bold tracking-[0.04em] uppercase max-lg:min-w-0">
          {type.name}
        </span>
        {/* Below `sm` the badges stack, with room held for Complete so its arrival moves nothing. */}
        <span
          className={cn(
            "flex shrink-0 flex-col items-end justify-end gap-1 sm:flex-row sm:items-center sm:gap-2",
            type.published > 0 &&
              (type.newCount > 0 ? "max-sm:min-h-20" : "max-sm:min-h-13"),
          )}
        >
          <Suspense fallback={null}>
            <CompleteBadge puzzleIds={type.puzzleIds} solved={solved} />
          </Suspense>
          {type.newCount > 0 && <Badge>{`${type.newCount} new`}</Badge>}
          <Badge variant="outline">{status}</Badge>
        </span>
      </span>
      <span className="text-sm text-muted-foreground">{type.description}</span>
    </>
  );
}
