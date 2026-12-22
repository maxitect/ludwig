import { leadInClass } from "@/components/trail/trail-lead-in";
import { TERM_PAGES } from "@/config/search-terms";
import { cn } from "@/utils/cn";

/** What the chess term in a puzzle's title means, for a visitor who searched the term; nothing for other puzzles. Touch layouts print it under the solver (`SolveChrome`'s `termNote`). */
export function TermNote({ page }: { page: string }) {
  const meaning = TERM_PAGES[page]?.meaning;
  if (!meaning) return null;
  return (
    <p data-term-note className={cn(leadInClass, "touch:hidden")}>
      {meaning}
    </p>
  );
}
