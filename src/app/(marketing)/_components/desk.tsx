import Link from "next/link";
import { Walker } from "@/components/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { TrailCard } from "@/components/trail/trail-card";
import { StandingLine } from "@/components/prompts/standing-line";
import {
  compactCardClass,
  linkCardCastClass,
  PuzzleCard,
  SolvedMark,
  stretchedLinkClass,
} from "@/components/puzzle/puzzle-card";
import { PuzzleThumbnail, TypeThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { DrawerChest } from "@/components/desk/desk-scene/drawer-chest";
import { BoardHero } from "@/components/desk/desk-scene/board-hero";
import { DeskHero } from "@/components/desk/desk-scene/desk-hero";
import { LinkedCaseFile } from "@/components/desk/desk-scene/linked-case-file";
import { ViewSwitch } from "@/components/desk/view-switch";
import { PER_BOARD } from "@/components/desk/desk-scene/board-model";
import { deskLayout } from "@/components/desk/desk-scene/model";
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
 * The Desk's 3D hero, in the layout the Desk and the Casebook share so its canvas lives through `/` and `/casebook`.
 * Checks the session row as `getDesk` does; a stale or revoked session renders no stage.
 */
export async function DeskStage() {
  if (!(await getCurrentUser({ disableCookieCache: true }))) return null;
  const desk = await getDesk();
  const layout = deskLayout(desk);
  const season = deskSeason(londonDate(new Date()), env.DESK_SEASON, env.VERCEL_ENV);

  return (
    <div className="group/desk -mt-7 scene:-mt-12 board:-mt-12 group-data-[stage=casebook]/stage:hidden group-data-[stage=casebook]/stage:book:block">
      <DeskTitle name={desk.name} />
      <ViewSwitch to="scene" />
      <ViewSwitch to="flat" />
      <DeskHero desk={layout} season={season} />
      <BoardHero desk={layout} season={season} />
      <ScenePreviews desk={desk} />
    </div>
  );
}

/** A stale session cookie lands here through the proxy rewrite, so it shows the landing instead of redirecting back. */
export async function Desk() {
  if (!(await getCurrentUser({ disableCookieCache: true }))) {
    return <TitleSequence as="div" />;
  }
  const desk = await getDesk();

  return (
    <>
      <ContinueShelf continuing={desk.continuing} />
      <FavouritesShelf favourites={desk.favourites} />
      <TodayShelf today={desk.today} />
      <WeekShelf week={desk.week} />
      <RecommendedShelf recommended={desk.recommended} />
      <DrawersShelf drawers={desk.drawers} />
      <TrailCard />
      <LinkedCaseFile drawers={desk.drawers} />
      {!desk.notifyDigest && <StandingLine id="account_email" />}
    </>
  );
}

/**
 * The page's heading, left-aligned in both views and centred on the line the view switch sits on (44px down the stage's
 * `main`, which the plain heading is pulled up to by the stage's `-mt-7`). Over the 3D desk it is set into the top of the
 * scene, and over the easel the same at a smaller size; the name is on the scene's nameplate (kept here for assistive
 * technology), and wherever neither scene draws, the name shows under the heading, with room beside it for the switch.
 * While a drawer is slid out (or, on a short landscape screen, in the whole drawer view) the camera frames the desk top
 * where the heading sits, and while the easel's camera is at
 * its plan chest the board's cards are behind it (`data-chest`), so it steps aside (still in the a11y tree, and no longer
 * catching presses). The box is the text's own, so the canvas around it still takes presses and the heading can be
 * selected and copied like any text.
 */
function DeskTitle({ name }: { name: string }) {
  return (
    <hgroup className="flex flex-col gap-1 pr-[7.5rem] group-data-[stage=casebook]/stage:hidden book:absolute book:top-11 book:left-4 book:z-10 book:w-max book:max-w-[calc(100%-9.5rem)] sm:book:max-w-[calc(100%-11.5rem)] book:-translate-y-1/2 book:cursor-text book:p-0 sm:book:left-8 scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:pointer-events-none scene:group-has-[[data-view=drawers][data-open]:not([data-open=under-pad])]/desk:opacity-0 [@media(max-height:28rem)]:scene:group-has-[[data-view=drawers]]/desk:pointer-events-none [@media(max-height:28rem)]:scene:group-has-[[data-view=drawers]]/desk:opacity-0 board:transition-opacity board:duration-300 board:group-has-[[data-chest]]/desk:pointer-events-none board:group-has-[[data-chest]]/desk:opacity-0">
      <h1 className="font-display text-5xl font-bold tracking-[0.04em] uppercase scene:text-[clamp(1.25rem,min(2.6vw,5.5svh),3rem)] scene:tracking-[0.12em] board:text-base board:leading-7 board:tracking-[0.12em]">
        Your Desk
      </h1>
      <p className="font-display text-lg font-light tracking-[0.04em] uppercase scene:sr-only board:sr-only">{name}</p>
    </hgroup>
  );
}

/**
 * The four puzzle shelves give way to the 3D hero wherever it shows: the desk where the screen is at least as wide as it
 * is tall (`scene:`), the drawing board where it is taller (`board:`, both in `globals.css`).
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
                large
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

function PuzzleList({ puzzles }: { puzzles: (DeskData["today"][number] & { day?: string | null })[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {puzzles.map((puzzle) => (
        <li key={puzzle.id}>
          <PuzzleCard
            large
            href={puzzleHref(puzzle)}
            typeKey={puzzle.typeKey}
            puzzleId={puzzle.id}
            title={puzzle.title}
            typeName={puzzle.type.name}
            difficulty={puzzle.difficulty}
            note={puzzle.day ?? undefined}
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
    <Shelf
      id="this-week"
      title="This week"
      className={pileShelfClass}
      action={
        <Link href="/this-week" prefetch={false} className={buttonVariants({ size: "sm" })}>
          All of this week
        </Link>
      }
    >
      {week.length === 0 ? (
        <p>Nothing else from this week yet. Today&apos;s dailies are in Today.</p>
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
              large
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

function DrawersShelf({ drawers }: { drawers: DeskData["drawers"] }) {
  return (
    <Shelf id="drawers" title="In the drawers" className={pileShelfClass}>
      <p>
        Press a drawer to open it. Some are locked{drawers.some((drawer) => drawer.locked && drawer.fastening === "jam") && " and one is stuck"}, and
        some hold puzzles that are listed nowhere else.
      </p>
      <DrawerChest drawers={drawers} />
    </Shelf>
  );
}

/**
 * The sheets the scenes draw for their first frame (each pile's top one and the easel's first board) and the open
 * drawers' loose ones, rendered for them to rasterise (`data-preview`); never displayed. In the stage, so `/casebook`
 * (which has no shelves) draws the same desk. The scenes draw every other sheet from its card on the shelves, which are
 * `large` too, so a puzzle's picture is one download.
 */
function ScenePreviews({ desk }: { desk: DeskData }) {
  const piles = [desk.continuing.map(({ puzzle }) => puzzle), desk.today, desk.week, desk.recommended.picks].filter(
    (pile) => pile.length > 0,
  );
  const sheets = [
    ...piles.map(([top]) => top),
    ...(piles[0]?.slice(0, PER_BOARD) ?? []),
    ...desk.drawers.flatMap((drawer) => (drawer.locked ? (drawer.fastening === "jam" ? [drawer.scrap] : []) : drawer.sheets)),
  ];
  const unique = [...new Map(sheets.map((sheet) => [sheet.id, sheet])).values()];
  if (unique.length === 0) return null;
  return (
    <div hidden>
      {unique.map((sheet) => (
        <PuzzleThumbnail key={sheet.id} typeKey={sheet.typeKey} puzzleId={sheet.id} large />
      ))}
    </div>
  );
}
