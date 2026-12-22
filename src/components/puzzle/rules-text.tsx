import { SightDiagram } from "@/puzzles/_shared/sight-diagram";
import type { Rules } from "@/puzzles/rules";
import { cn } from "@/utils/cn";

export function RulesText({ rules: { line, more, example, sight, play } }: { rules: Rules }) {
  return (
    <div data-rules className="flex flex-col gap-1.5">
      <p>{line}</p>
      {sight && <SightDiagram kind={sight} />}
      {example && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display font-bold tabular-nums">{example.numbers}</span>
          <span
            role="img"
            aria-label={`A row of ${example.cells.length} cells: ${describe(example.cells)}`}
            className="paper-sheet flex p-1 shadow-none"
          >
            <span className="flex border-t-2 border-l-2 border-current">
              {[...example.cells].map((cell, i) => (
                <span key={i} className={cn("size-5 border-r-2 border-b-2 border-current", cell === "#" && "bg-current bg-clip-content p-0.5")} />
              ))}
            </span>
          </span>
          <span>{example.caption}</span>
        </p>
      )}
      {more?.map((sentence) => <p key={sentence}>{sentence}</p>)}
      {play && <p className="print:hidden">{play}</p>}
    </div>
  );
}

const describe = (cells: string) =>
  cells
    .match(/#+|\.+/g)!
    .map((group) => `${group.length} ${group[0] === "#" ? "shaded" : "empty"}`)
    .join(", ");
