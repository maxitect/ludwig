import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Walker } from "@/components/brand";
import { TrailLeadIn } from "@/components/trail/trail-lead-in";
import { SolveChrome } from "@/components/puzzle/solve-chrome";
import { SolvePageMark } from "@/components/puzzle/solve-page-mark";
import {
  getPuzzleStaticParams,
  getPuzzleSummary,
} from "@/lib/data/catalogue";
import {
  getAttemptState,
  getCompletion,
  getSolvedEpilogue,
} from "@/lib/data/attempts";
import { isTrailStep, TRAIL_VOLUME } from "@/config/trail";
import { getTrailFacts } from "@/lib/data/trail";
import { solveLayoutOf, wideSolveTypes } from "@/config/solve-layout";
import { getPuzzleForPlay } from "@/lib/data/puzzles";
import { getCurrentUser, getUserChessNotation } from "@/lib/data/user";

export const generateStaticParams = getPuzzleStaticParams;

/** Unknown params must 404 with a real status, so the page resolves them before streaming. */
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/puzzles/[type]/[slug]">): Promise<Metadata> {
  const { type, slug } = await params;
  const summary = await getPuzzleSummary(type, slug);
  if (!summary) return {};
  return {
    title: `${summary.title} | ${summary.typeName} | Ludwig.`,
    description: `${summary.typeName}: ${summary.title}`,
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
      className={`mx-auto flex ${wideSolveTypes.has(type) ? "max-w-7xl" : "max-w-3xl"} flex-col gap-8 px-4 py-12 sm:px-8 desk:max-w-7xl desk:py-3 desk:has-data-trail-lead-in:[--lead-in:3.25rem] touch:h-dvh touch:max-w-none touch:gap-0 touch:overflow-hidden touch:p-0`}
    >
      <SolvePageMark />
      <TrailLeadIn slug={slug} />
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
  const inTrail = summary.volumeSlug === TRAIL_VOLUME;
  const [play, user, trailFacts] = await Promise.all([
    getPuzzleForPlay(typeKey, slug),
    getCurrentUser(),
    inTrail ? getTrailFacts() : null,
  ]);
  if (!play) notFound();
  const nextLabel = !inTrail
    ? undefined
    : summary.next && isTrailStep(summary.next.slug)
      ? "Next clue"
      : "Make the accusation";
  const [initialState, chessNotation, completion, epilogue] = user
    ? await Promise.all([
        getAttemptState(user.id, play.puzzle.id),
        getUserChessNotation(user.id),
        getCompletion(user.id, play.puzzle.id),
        getSolvedEpilogue(user.id, play.puzzle.id, typeKey),
      ])
    : [null, undefined, null, null];

  return (
    <SolveChrome
      puzzleId={play.puzzle.id}
      typeKey={typeKey}
      typeName={summary.typeName}
      category={summary.categoryName}
      title={summary.title}
      difficulty={summary.difficulty}
      payload={play.payload}
      initialState={initialState}
      completion={completion}
      epilogue={epilogue}
      signedIn={user !== null}
      chessNotation={chessNotation}
      trail={isTrailStep(slug)}
      caseFile={inTrail ? { fact: trailFacts?.[play.puzzle.id] ?? null } : null}
      signInHref={`/sign-in?next=${encodeURIComponent(`/puzzles/${typeKey}/${slug}`)}`}
      nextHref={
        summary.next ? `/puzzles/${summary.next.typeKey}/${summary.next.slug}` : null
      }
      nextLabel={nextLabel}
    />
  );
}
