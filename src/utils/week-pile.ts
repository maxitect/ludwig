import { MAX_SHEETS } from "@/components/desk/desk-scene/model";
import type { getWeekReleases } from "@/lib/data/this-week";
import { londonMidnight } from "@/utils/london-time";

type Releases = Awaited<ReturnType<typeof getWeekReleases>>;
type Listed = Pick<Releases["added"][number], "id" | "typeKey" | "slug" | "title" | "difficulty" | "type">;

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

const DATED_TITLE = /\d{4}-\d{2}-\d{2}|\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/;

const sheet = ({ id, typeKey, slug, title, difficulty, type }: Listed, solved: Set<string>) => ({
  id,
  typeKey,
  slug,
  title,
  difficulty,
  type,
  solved: solved.has(id),
});

/**
 * The Desk's This week pile: the pair, then what is new in the Collection, then the unsolved dailies of earlier days
 * this week, newest day first, each puzzle once and at most `MAX_SHEETS` of them. A puzzle in the Today pile
 * (`inToday`, by id) is left out, a pair puzzle included. `today` and `weekStart` are the
 * request's, so releases cached before midnight never count a past day as today or last week as this one. `day` is
 * set on an earlier daily whose title does not carry its date.
 */
export function weekPile(
  pair: Listed[],
  { added, days }: Pick<Releases, "added" | "days">,
  { today, weekStart, inToday, solved }: { today: string; weekStart: string; inToday: Set<string>; solved: Set<string> },
) {
  const since = londonMidnight(weekStart);
  const candidates = [
    ...pair.map((puzzle) => ({ ...sheet(puzzle, solved), day: null })),
    ...added
      .filter(({ publishedAt }) => publishedAt! >= since)
      .map((puzzle) => ({ ...sheet(puzzle, solved), day: null })),
    ...days
      .filter(({ date }) => date >= weekStart && date < today)
      .flatMap(({ date, puzzles }) =>
        puzzles
          .filter(({ id }) => !solved.has(id))
          .map((puzzle) => ({
            ...sheet(puzzle, solved),
            day: DATED_TITLE.test(puzzle.title) ? null : dayFormat.format(new Date(`${date}T00:00:00Z`)),
          })),
      ),
  ];
  const unique = new Map<string, (typeof candidates)[number]>();
  for (const candidate of candidates) {
    if (!inToday.has(candidate.id) && !unique.has(candidate.id)) unique.set(candidate.id, candidate);
  }
  return [...unique.values()].slice(0, MAX_SHEETS);
}
