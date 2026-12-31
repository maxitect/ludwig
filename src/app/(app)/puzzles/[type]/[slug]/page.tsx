import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Walker } from "@/components/brand";
import { TermNote } from "@/components/puzzle/term-note";
import { TrailLeadIn } from "@/components/trail/trail-lead-in";
import { SolveChrome } from "@/components/puzzle/solve-chrome";
import { SolvePageMark } from "@/components/puzzle/solve-page-mark";
import { SavePuzzle } from "@/components/shell/save-puzzle";
import { SolvedGearsBefore } from "@/puzzles/gears/solved-before";
import { offlinePictures } from "@/puzzles/offline-pictures";
import {
  getPuzzleStaticParams,
  getPuzzleSummary,
  getTypeNames,
} from "@/lib/data/catalogue";
import {
  getAttemptState,
  getCompletion,
  getLastSavedAt,
  getSolvedEpilogue,
  hasCompletedType,
} from "@/lib/data/attempts";
import { TERM_PAGES } from "@/config/search-terms";
import { puzzleSnippet } from "@/config/site";
import { isTrailStep, LEAD_INS, TRAIL_VOLUME } from "@/config/trail";
import { nextTrailStep } from "@/components/trail/trail-slots";
import { getTrailFacts, getTrailSteps } from "@/lib/data/trail";
import { solveLayoutOf, wideSolveTypes } from "@/config/solve-layout";
import { getPuzzleRating } from "@/lib/data/feedback";
import { getPuzzleForPlay } from "@/lib/data/puzzles";
import { getHarderPuzzleIds } from "@/lib/data/reverse-chess";
import { payloadSchema as reverseChessPayload } from "@/puzzles/reverse-chess/schema";
import { getCaseFilePlace, getPuzzleLock, hasUnlocked } from "@/lib/data/desk-drawers";
import Link from "next/link";
import { getCurrentUser, getUserChessNotation, getUserNotifyDigest } from "@/lib/data/user";
import { londonDate } from "@/utils/london-time";
import { caseFileHref } from "@/utils/case-file-link";
import { FASTENING_WORDS, type Fastening } from "@/config/desk-fastening";

export const generateStaticParams = getPuzzleStaticParams;

/** Unknown params must 404 with a real status, so the page resolves them before streaming. */
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/puzzles/[type]/[slug]">): Promise<Metadata> {
  const { type, slug } = await params;
  const [summary, lock] = await Promise.all([
    getPuzzleSummary(type, slug),
    getPuzzleLock(type, slug),
  ]);
  if (!summary) return {};
  if (lock) return { title: FASTENING_WORDS[lock.fastening].pageTitle, robots: { index: false } };
  return {
    ...puzzleSnippet(
      summary.title,
      summary.typeName,
      summary.typeDescription,
      `${type}/${slug}` in TERM_PAGES,
    ),
    alternates: { canonical: `/puzzles/${type}/${slug}` },
  };
}

export default async function SolvePage({
  params,
}: PageProps<"/puzzles/[type]/[slug]">) {
  const { type, slug } = await params;
  const summary = await getPuzzleSummary(type, slug);
  if (!summary) notFound();

  return (
    <main
      data-solve-layout={solveLayoutOf(type) ?? undefined}
      className={`mx-auto flex ${wideSolveTypes.has(type) ? "max-w-7xl" : "max-w-3xl"} flex-col gap-8 px-4 py-12 sm:px-8 ${solveLayoutOf(type) === "stage" ? "desk:max-w-none desk:flex-1" : "desk:max-w-7xl"} desk:py-3 desk:has-data-trail-lead-in:[--lead-in:3.25rem] desk:has-data-term-note:[--lead-in:3.25rem] touch:h-dvh touch:max-w-none touch:gap-0 touch:overflow-hidden touch:p-0`}
    >
      <SolvePageMark />
      {/* A clue's next step opens at midnight, so its saved copy is fetched again on a later day's visit. */}
      <SavePuzzle path={`/puzzles/${type}/${slug}`} daily={summary.volumeSlug === TRAIL_VOLUME} />
      {solveLayoutOf(type) !== "stage" && <TrailLeadIn slug={slug} />}
      <TermNote page={`${type}/${slug}`} />
      <Suspense
        fallback={
          <div
            data-footer-pending
            className={solveLayoutOf(type) === "board-only" ? undefined : "min-h-dvh"}
          >
            <Walker />
          </div>
        }
      >
        <Solve typeKey={type} slug={slug} summary={summary} />
      </Suspense>
    </main>
  );
}

async function Solve({
  typeKey,
  slug,
  summary,
}: {
  typeKey: string;
  slug: string;
  summary: NonNullable<Awaited<ReturnType<typeof getPuzzleSummary>>>;
}) {
  const lock = await getPuzzleLock(typeKey, slug);
  if (lock) {
    const reader = await getCurrentUser();
    if (!reader || !(await hasUnlocked(reader.id, lock))) {
      return <ShutDrawer fastening={lock.fastening} signedIn={reader !== null} next={`/puzzles/${typeKey}/${slug}`} />;
    }
  }
  const inTrail = summary.volumeSlug === TRAIL_VOLUME;
  const [play, user, trailFacts, typeNames] = await Promise.all([
    getPuzzleForPlay(typeKey, slug),
    getCurrentUser(),
    inTrail ? getTrailFacts() : null,
    getTypeNames(),
  ]);
  if (!play) notFound();
  // Read before the state: a save landing between the two then makes offline work step aside, never overwrite it.
  const savedAt = user ? await getLastSavedAt(user.id, play.puzzle.id) : null;
  const [initialState, chessNotation, completion, epilogue, rating, notifyDigest, solvedTypeBefore] = user
    ? await Promise.all([
        getAttemptState(user.id, play.puzzle.id),
        getUserChessNotation(user.id),
        getCompletion(user.id, play.puzzle.id),
        getSolvedEpilogue(user.id, play.puzzle.id),
        getPuzzleRating(user.id, play.puzzle.id),
        getUserNotifyDigest(user.id),
        // Only the gears offer a first step to someone new to them.
        typeKey === "gears" && hasCompletedType(user.id, typeKey),
      ])
    : [null, undefined, null, null, null, false, false];
  // `summary` comes with the prerendered shell, so its missing next step may have opened at midnight since.
  const next =
    summary.next ??
    (inTrail
      ? nextTrailStep(await getTrailSteps(londonDate(new Date())), slug)
      : null);
  const nextLabel = !inTrail
    ? undefined
    : next && isTrailStep(next.slug)
      ? "Next clue"
      : "Make the accusation";

  const harderIds =
    typeKey === "reverse-chess"
      ? await getHarderPuzzleIds({
          payload: reverseChessPayload.parse(play.payload),
          difficulty: summary.difficulty,
          trail: inTrail,
        })
      : [];

  // The Desk is an account's own, so a guest has no case file to go back to.
  const casePlace = user ? await getCaseFilePlace(typeKey, slug) : null;

  const pictures = offlinePictures(typeKey, play.payload);
  return (
    <SolvedGearsBefore value={solvedTypeBefore}>
      {/* A saved copy is listed by this name, and kept with these pictures. */}
      <span
        hidden
        data-offline-name={`${summary.title} · ${summary.typeName}`}
        data-offline-pictures={pictures.join(" ") || undefined}
      />
      <SolveChrome
        puzzleId={play.puzzle.id}
        typeKey={typeKey}
        slug={slug}
        typeName={summary.typeName}
        typeNames={typeNames}
        category={summary.categoryName}
        title={summary.title}
        difficulty={summary.difficulty}
        payload={play.payload}
        initialState={initialState}
        savedAt={initialState === null ? null : savedAt}
        completion={completion}
        epilogue={epilogue}
        signedIn={user !== null}
        wantsEmail={user !== null && !notifyDigest}
        rating={rating}
        chessNotation={chessNotation}
        trail={isTrailStep(slug)}
        leadIn={solveLayoutOf(typeKey) === "stage" ? LEAD_INS[slug] : undefined}
        termNote={TERM_PAGES[`${typeKey}/${slug}`]?.meaning}
        harderIds={harderIds}
        deskCaseHref={casePlace ? caseFileHref(casePlace) : null}
        caseFile={inTrail ? { fact: trailFacts?.[play.puzzle.id] ?? null } : null}
        signInHref={`/sign-in?next=${encodeURIComponent(`/puzzles/${typeKey}/${slug}`)}`}
        nextHref={
          next ? `/puzzles/${next.typeKey}/${next.slug}` : null
        }
        nextLabel={nextLabel}
        share={{
          to: inTrail ? "/snowed-in" : `/puzzles/${typeKey}/${slug}`,
          dailyDate: summary.dailyDate,
        }}
        />
    </SolvedGearsBefore>
  );
}

const linkClass =
  "font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** A puzzle kept in a shut drawer: nothing of it is sent until the player has opened the drawer on their desk. */
function ShutDrawer({ fastening, signedIn, next }: { fastening: Fastening; signedIn: boolean; next: string }) {
  const { pageTitle, state } = FASTENING_WORDS[fastening];
  return (
    <section data-offline-name={pageTitle} aria-labelledby="shut-drawer" className="paper-sheet flex flex-col gap-3 p-6">
      <h1 id="shut-drawer" className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        {pageTitle}
      </h1>
      <p>This puzzle is kept in a drawer of the Desk that is still {state}.</p>
      <p>
        {signedIn ? (
          <Link href="/" className={linkClass}>
            Back to your desk
          </Link>
        ) : (
          <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className={linkClass}>
            Sign in to open your desk
          </Link>
        )}
      </p>
    </section>
  );
}
