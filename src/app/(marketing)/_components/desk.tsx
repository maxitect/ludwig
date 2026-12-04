import Link from "next/link";
import { GridPaper, Walker } from "@/components/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { TrailCard } from "@/components/trail/trail-card";
import {
  compactCardClass,
  linkCardCastClass,
  PuzzleCard,
  SolvedMark,
  stretchedLinkClass,
} from "@/components/puzzle/puzzle-card";
import { PuzzleThumbnail, TypeThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { DrawerShelfList } from "@/components/desk/desk-scene/drawer-list";
import { DeskCharts } from "@/components/desk/desk-charts";
import { BoardHero } from "@/components/desk/desk-scene/board-hero";
import { DeskHero } from "@/components/desk/desk-scene/desk-hero";
import { deskLayout } from "@/components/desk/desk-scene/model";
import { StatTiles } from "@/components/desk/stat-tiles";
import { CHARTS_MIN_SOLVES } from "@/config/desk";
import { deskSeason } from "@/config/season";
import { env } from "@/env";
import { getDesk } from "@/lib/data/desk";
import { cn } from "@/utils/cn";
import { londonDate } from "@/utils/london-time";
import { getCurrentUser } from "@/lib/data/user";
import { TitleSequence } from "./title-sequence";

type DeskData = Awaited<ReturnType<typeof getDesk>>;

const headingClass =
  "border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase";

const touched = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const puzzleHref = (puzzle: { typeKey: string; slug: string }) =>
  `/puzzles/${puzzle.typeKey}/${puzzle.slug}`;

/**
 * A stale session cookie lands here through the proxy rewrite, so it shows the landing instead of redirecting back.
 * Checks the session row as `getDesk` does, so a revoked session inside the cookie cache also gets the landing.
 */
export async function Desk() {
  if (!(await getCurrentUser({ disableCookieCache: true }))) {
    return <TitleSequence />;
  }
  const desk = await getDesk();
  const layout = deskLayout(desk);
  const season = deskSeason(londonDate(new Date()), env.DESK_SEASON, env.VERCEL_ENV);

  return (
    <DeskFrame>
      <div className="group/desk relative scene:-mt-12">
        <DeskTitle name={desk.name} />
        <DeskHero desk={layout} season={season} />
      </div>
      <BoardHero desk={layout} season={season} />
      <DrawerPreviews drawers={desk.drawers} />
      <ContinueShelf continuing={desk.continuing} />
      <FavouritesShelf favourites={desk.favourites} />
      <TodayShelf today={desk.today} />
      <WeekShelf week={desk.week} />
      <RecommendedShelf recommended={desk.recommended} />
      <DrawersShelf drawers={desk.drawers} />
      <TrailCard />
      <Stats stats={desk.stats} charts={desk.charts} />
    </DeskFrame>
  );
}

export function DeskFrame({ children }: { children: React.ReactNode }) {
  return (
    <GridPaper className="flex-1 overflow-x-clip">
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
        {children}
      </main>
    </GridPaper>
  );
}

/**
 * The page's heading. Over the 3D desk it is set into the top of the scene, and the name is on the desk's nameplate
 * (kept here for assistive technology); wherever the desk does not draw, the name shows under the heading. While a
 * drawer is slid out the camera frames the desk top where the heading sits, so it steps aside (still in the a11y tree,
 * and no longer catching presses). The box is the text's own, so the canvas around it still takes presses and the
 * heading can be selected and copied like any text.
 */
function DeskTitle({ name }: { name: string }) {
  return (
    <hgroup className="flex flex-col gap-1 scene:absolute scene:top-[clamp(1rem,2.6svh,2rem)] scene:left-1/2 scene:z-10 scene:w-max scene:-translate-x-1/2 scene:cursor-text scene:items-center scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:pointer-events-none scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:opacity-0">
      <h1 className="font-display text-5xl font-bold tracking-[0.04em] uppercase scene:text-[clamp(1.75rem,2.6vw,3rem)] scene:tracking-[0.12em]">
        Your Desk
      </h1>
      <p className="font-display text-lg font-light tracking-[0.04em] uppercase scene:sr-only">{name}</p>
    </hgroup>
  );
}

/**
 * The four puzzle shelves give way to the 3D hero wherever it shows: the desk from `sm` up (`scene:`), the drawing board
 * under it (`board:`, both in `globals.css`).
 */
const pileShelfClass = "scene:hidden board:hidden";

function Shelf({
  id,
  title,
  action,
  className,
  children,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-end gap-3 border-b-2 border-border pb-1">
        <h2 id={id} className={cn(headingClass, "flex-1 border-b-0 pb-0")}>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function PlayAnything() {
  return (
    <Link href="/play" prefetch={false} className={buttonVariants({ size: "sm" })}>
      Play anything
    </Link>
  );
}

function ContinueShelf({ continuing }: { continuing: DeskData["continuing"] }) {
  return (
    <Shelf
      id="continue"
      title="Continue"
      className={pileShelfClass}
      action={continuing.length > 0 ? <PlayAnything /> : undefined}
    >
      {continuing.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <Walker />
          <p>Nothing in progress. Start a puzzle and it will wait here.</p>
          <div className="flex flex-wrap items-center gap-4">
            <PlayAnything />
            <Link
              href="/puzzles"
              className="font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Open the Collection
            </Link>
          </div>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {continuing.map(({ puzzle, lastSavedAt }) => (
            <li key={puzzleHref(puzzle)}>
              <PuzzleCard
                href={puzzleHref(puzzle)}
                typeKey={puzzle.typeKey}
                puzzleId={puzzle.id}
                title={puzzle.title}
                typeName={puzzle.type.name}
                difficulty={puzzle.difficulty}
                note={touched.format(lastSavedAt)}
              />
            </li>
          ))}
        </ul>
      )}
    </Shelf>
  );
}

function FavouritesShelf({
  favourites,
}: {
  favourites: DeskData["favourites"];
}) {
  return (
    <Shelf id="favourites" title="Your favourites">
      {favourites.length === 0 ? (
        <p>
          Star a puzzle type in{" "}
          <Link
            href="/puzzles"
            className="font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            the Collection
          </Link>{" "}
          and it will wait here.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {favourites.map((favourite) => (
            <li key={favourite.key}>
              <Card
                className={cn("h-full", linkCardCastClass, compactCardClass)}
              >
                <CardContent>
                  <TypeThumbnail
                    typeKey={favourite.key}
                    puzzleId={favourite.newest?.id ?? null}
                    className="w-full sm:w-full"
                  />
                </CardContent>
                <CardHeader>
                  <CardTitle>
                    <Link
                      href={`/puzzles/${favourite.key}`}
                      className={stretchedLinkClass}
                    >
                      {favourite.name}
                    </Link>
                  </CardTitle>
                  <CardDescription>
                    {favourite.newest
                      ? `Newest: ${favourite.newest.title}`
                      : "Nothing published yet"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-semibold">
                    {favourite.fresh} new since your last visit
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Shelf>
  );
}

function PuzzleList({ puzzles }: { puzzles: DeskData["today"] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {puzzles.map((puzzle) => (
        <li key={puzzle.id}>
          <PuzzleCard
            href={puzzleHref(puzzle)}
            typeKey={puzzle.typeKey}
            puzzleId={puzzle.id}
            title={puzzle.title}
            typeName={puzzle.type.name}
            difficulty={puzzle.difficulty}
            solved={puzzle.solved ? <SolvedMark /> : null}
          />
        </li>
      ))}
    </ul>
  );
}

function TodayShelf({ today }: { today: DeskData["today"] }) {
  return (
    <Shelf id="today" title="Today" className={pileShelfClass}>
      {today.length === 0 ? (
        <p>No dailies are out yet today.</p>
      ) : (
        <PuzzleList puzzles={today} />
      )}
    </Shelf>
  );
}

function WeekShelf({ week }: { week: DeskData["week"] }) {
  return (
    <Shelf id="this-week" title="This week" className={pileShelfClass}>
      {week.length === 0 ? (
        <p>No pair has been set for this week yet.</p>
      ) : (
        <PuzzleList puzzles={week} />
      )}
    </Shelf>
  );
}

function RecommendedShelf({
  recommended,
}: {
  recommended: DeskData["recommended"];
}) {
  if (recommended.picks.length === 0) return null;
  return (
    <Shelf id="recommended" title="Recommended for you" className={pileShelfClass}>
      {recommended.coldStart && (
        <p>Popular starts: the puzzles most players begin with.</p>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {recommended.picks.map((pick) => (
          <li key={pick.id}>
            <PuzzleCard
              href={puzzleHref(pick)}
              typeKey={pick.typeKey}
              puzzleId={pick.id}
              title={pick.title}
              typeName={pick.typeName}
              difficulty={pick.difficulty}
              reason={pick.reason}
            />
          </li>
        ))}
      </ul>
    </Shelf>
  );
}

function Stats({
  stats,
  charts,
}: {
  stats: DeskData["stats"];
  charts: DeskData["charts"];
}) {
  return (
    <Shelf id="stats" title="Your stats">
      <StatTiles
        stats={stats}
        categories={charts.categories}
        fastest={charts.fastest}
      />
      {stats.total < CHARTS_MIN_SOLVES ? (
        <div className="flex flex-col items-start gap-3">
          <Walker />
          <p>Solve a few more and the charts fill in.</p>
        </div>
      ) : (
        <DeskCharts charts={charts} currentStreak={stats.currentStreak} />
      )}
      <Link
        href="/casebook"
        className="w-fit font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Open the Casebook
      </Link>
    </Shelf>
  );
}

function DrawersShelf({ drawers }: { drawers: DeskData["drawers"] }) {
  return (
    <Shelf id="drawers" title="In the drawers" className={pileShelfClass}>
      <DrawerShelfList drawers={drawers} />
    </Shelf>
  );
}

/** The loose sheets in the open drawers, rendered for the 3D desk to rasterise (`data-preview`); never displayed. */
function DrawerPreviews({ drawers }: { drawers: DeskData["drawers"] }) {
  const sheets = drawers.flatMap((drawer) => (drawer.locked ? [] : drawer.sheets));
  if (sheets.length === 0) return null;
  return (
    <div hidden>
      {sheets.map((sheet) => (
        <PuzzleThumbnail key={sheet.id} typeKey={sheet.typeKey} puzzleId={sheet.id} />
      ))}
    </div>
  );
}
