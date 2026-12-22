import { leadInClass } from "@/components/trail/trail-lead-in";
import { TERM_PAGES } from "@/config/search-terms";

/** What the chess term in a puzzle's title means, for a visitor who searched the term; nothing for other puzzles. */
export function TermNote({ page }: { page: string }) {
  const meaning = TERM_PAGES[page]?.meaning;
  if (!meaning) return null;
  return (
    <p data-term-note className={leadInClass}>
      {meaning}
    </p>
  );
}
