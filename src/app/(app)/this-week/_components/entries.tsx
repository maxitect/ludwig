import Link from "next/link";
import { Suspense } from "react";
import { PuzzleCard } from "@/components/puzzle/puzzle-card";
import { ProgressBadge, type SolvedIds } from "@/components/puzzle/solved-badge";

export type Entry = {
  id: string;
  typeKey: string;
  slug: string;
  title: string;
  difficulty: number;
  type: { name: string };
};

export type Marks = { solved: SolvedIds; started: SolvedIds };

const puzzleHref = ({ typeKey, slug }: Entry) => `/puzzles/${typeKey}/${slug}`;

function Mark({ puzzleId, marks }: { puzzleId: string; marks: Marks }) {
  return (
    <Suspense fallback={null}>
      <ProgressBadge puzzleId={puzzleId} {...marks} />
    </Suspense>
  );
}

export function CardGrid({ puzzles, marks }: { puzzles: Entry[]; marks: Marks }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
      {puzzles.map((puzzle) => (
        <li key={puzzle.id}>
          <PuzzleCard
            href={puzzleHref(puzzle)}
            typeKey={puzzle.typeKey}
            puzzleId={puzzle.id}
            title={puzzle.title}
            typeName={puzzle.type.name}
            difficulty={puzzle.difficulty}
            solved={<Mark puzzleId={puzzle.id} marks={marks} />}
          />
        </li>
      ))}
    </ul>
  );
}

export function RowList({ puzzles, marks }: { puzzles: Entry[]; marks: Marks }) {
  return (
    <ul className="flex flex-col">
      {puzzles.map((puzzle) => (
        <li key={puzzle.id}>
          <Link
            href={puzzleHref(puzzle)}
            prefetch={false}
            className="flex items-center justify-between gap-4 py-1 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 font-display text-lg font-semibold tracking-[0.04em] uppercase">
              {puzzle.title}
              <span className="ml-3 text-sm font-light">{puzzle.type.name}</span>
            </span>
            <Mark puzzleId={puzzle.id} marks={marks} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
