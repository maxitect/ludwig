import type { Metadata } from "next";
import { fanSiteDescription } from "@/config/site";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { Credit } from "@/components/brand";
import { SolvedBadge, type SolvedIds } from "@/components/puzzle/solved-badge";
import { PuzzleThumbnail } from "@/components/puzzle/puzzle-thumbnail";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { WHOLE_STORY_ID } from "@/config/reverse-chess";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getReverseChessHub } from "@/lib/data/reverse-chess";
import { PieceGlyph, type PieceKind } from "@/puzzles/_shared/chess-board";
import "./hub.css";

export const metadata: Metadata = {
  title: "Reverse Chess",
  description: fanSiteDescription(
    "Reverse Chess: deduce the last move, as in series 1, episode 4. Instead of working out what comes next, you deduce what came before.",
  ),
  alternates: { canonical: "/reverse-chess" },
};

type Hub = Awaited<ReturnType<typeof getReverseChessHub>>;

type Section = {
  key: Exclude<keyof Hub, "nextWholeStory">;
  id: string;
  top: string;
  title: string;
  blurb: string;
  /** A group that is left off the page while it has no puzzles. */
  optional?: boolean;
};

const SECTIONS = [
  {
    key: "lastMove",
    id: "last-move",
    top: "Mode A",
    title: "The Last Move",
    blurb: "One move back. What was just played?",
  },
  {
    key: "wholeStory",
    id: WHOLE_STORY_ID,
    top: "The Last Move",
    title: "The Whole Story",
    blurb: "Looking one move back won\u2019t be enough.",
    optional: true,
  },
  {
    key: "unwind",
    id: "unwind",
    top: "Mode B",
    title: "Unwind",
    blurb: "Take back several moves to reach an earlier position.",
  },
  {
    key: "proofGame",
    id: "proof-game",
    top: "Mode C",
    title: "Proof Game",
    blurb: "Take back every move, all the way to the starting position.",
  },
] satisfies readonly Section[];

const DECORATIVE_PIECES = [
  { piece: "king", className: "top-4 right-4 w-16 sm:top-2 sm:right-8 sm:w-44" },
  { piece: "knight", className: "hidden sm:block sm:top-32 sm:right-40 sm:w-28" },
] as const satisfies readonly { piece: PieceKind; className: string }[];

const HOW_IT_WORKS = [
  "You are shown a chess position, never the game that led to it.",
  "Drag a piece backwards to the square it came from.",
  "If it captured something, say what, and put it back.",
  "Only one answer keeps the whole story legal.",
];

const UNWIND_HOW_IT_WORKS = [
  "Unwind gives you a goal, such as \u201cBefore the black pawn left a7\u201d.",
  "Take back several moves in a row, one at a time, and the last position you reach must meet the goal.",
  "Wrong steps are allowed until you press Check, which flags the first one that could not have happened.",
  "Only one chain of take-backs gets there.",
];

const PROOF_GAME_HOW_IT_WORKS = [
  "You are shown a position reached by a real game from the starting position, and told how many half-moves it took.",
  "Take every move back, one at a time, until the board is the starting position again.",
  "Castling rights and the en passant square must come out right as well, not only the pieces.",
  "Only one game gets there. Move order matters.",
];

const ROTA_HOW_IT_WORKS = [
  "Read the incident sheet: it says where a worker was found, and where the rota had them.",
  "The board shows where each worker ended up on the site, and where the rota meant them to be.",
  "Pick two workers to unswap them, one step at a time, until everyone is back on the intended rota.",
  "Every clue must hold for the whole sequence of swaps, and no longer sequence fits them.",
  "Then accuse: of the first two workers to swap, name the one who insisted on it.",
];

export default async function ReverseChessPage() {
  const hub = await getReverseChessHub();
  const solved = getSolvedPuzzleIds(
    SECTIONS.flatMap(({ key }) => hub[key].map(({ id }) => id)),
  );

  return (
    <main className="relative mx-auto flex max-w-5xl flex-col gap-10 overflow-x-clip px-4 py-12 sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {DECORATIVE_PIECES.map(({ piece, className }) => (
          <div key={piece} className={`hub-piece absolute ${className}`}>
            <div className="size-full ink:hidden">
              <PieceGlyph colour="white" piece={piece} />
            </div>
            <div className="hidden size-full ink:block">
              <PieceGlyph colour="black" piece={piece} />
            </div>
          </div>
        ))}
      </div>
      <header className="relative">
        <Credit level={1} top="Reverse" bottom="Chess" />
      </header>
      <Card className="relative max-w-2xl">
        <CardContent>
          <blockquote className="flex flex-col gap-2">
            <p className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
              &ldquo;Instead of having to work out what comes next, you deduce
              what came before.&rdquo;
            </p>
            <footer className="text-sm text-muted-foreground">John, Ludwig</footer>
          </blockquote>
        </CardContent>
      </Card>
      <section
        aria-labelledby="how-it-works"
        className="relative flex max-w-2xl flex-col gap-4"
      >
        <h2
          id="how-it-works"
          className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
        >
          How it works
        </h2>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          The Last Move
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          Unwind
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {UNWIND_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          Proof Game
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {PROOF_GAME_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
          The Rota
        </h3>
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          {ROTA_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <ModeSections hub={hub} solved={solved} />
      <section aria-labelledby="rota" className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-1 border-b-2 border-border pb-1">
          <Credit
            id="rota"
            level={2}
            top="Mode D"
            bottom="The Rota"
            className="[&>span:last-child]:text-3xl"
          />
          <p className="text-sm text-muted-foreground">
            A worker died in the wrong zone. Work the swaps backwards to find
            who put them there.
          </p>
          <p className="font-display font-bold tracking-[0.04em] uppercase">
            &ldquo;We start with the end-game and we work backwards.&rdquo;
          </p>
        </div>
        <Link
          href="/puzzles/rota"
          className="flex items-center justify-between gap-4 border-2 border-border p-4 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="font-display text-lg font-semibold tracking-[0.04em] uppercase">
            Play The Rota
          </span>
          <ArrowRight aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}

const formatReleaseDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

function ModeSections({ hub, solved }: { hub: Hub; solved: SolvedIds }) {
  return SECTIONS.filter((section) => !section.optional || hub[section.key].length > 0).map(({ key, id, top, title, blurb }) => (
    <section
      key={key}
      aria-labelledby={id}
      className="relative flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1 border-b-2 border-border pb-1">
        <Credit
          id={id}
          level={2}
          top={top}
          bottom={title}
          className="scroll-mt-24 [&>span:last-child]:text-3xl"
        />
        <p className="text-sm text-muted-foreground">{blurb}</p>
        {key === "wholeStory" && hub.nextWholeStory && (
          <p className="text-sm">More on {formatReleaseDay(hub.nextWholeStory)}</p>
        )}
      </div>
      {hub[key].length === 0 ? (
        <p>No puzzles in this mode have been published yet.</p>
      ) : (
        <ul className="flex flex-col">
          {hub[key].map((puzzle) => (
            <li key={puzzle.id} className="border-b-2 border-border">
              <Link
                href={`/puzzles/reverse-chess/${puzzle.slug}`}
                prefetch={false}
                className="flex items-center justify-between gap-4 max-sm:gap-2.5 py-3 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <PuzzleThumbnail typeKey="reverse-chess" puzzleId={puzzle.id} />
                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:contents">
                  <span className="mr-auto font-display text-lg font-semibold tracking-[0.04em] uppercase">
                    {puzzle.title}
                  </span>
                  <span className="flex min-h-6 flex-wrap items-center gap-1 sm:min-h-0 sm:flex-nowrap sm:gap-3">
                    <Suspense fallback={null}>
                      <SolvedBadge puzzleId={puzzle.id} solved={solved} />
                    </Suspense>
                    {puzzle.isNew && <Badge>New</Badge>}
                    <Badge variant="difficulty" level={puzzle.difficulty} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  ));
}
