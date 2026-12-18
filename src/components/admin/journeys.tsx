import Link from "next/link";
import {
  AdminTable,
  Read,
  RangeNav,
  adminLink,
  formatCount,
  formatStamp,
  percent,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import {
  JOURNEYS_LIMIT,
  type AdminRange,
  type JourneyPlay,
} from "@/config/admin";
import { VISIT_GAP_MINUTES } from "@/config/analytics";
import { getAdminJourneys } from "@/lib/data/admin-journeys";
import {
  filterVisits,
  shortVisitor,
  summariseSources,
  type Visit,
} from "@/utils/admin-journeys";

type View = { range: AdminRange; source?: string; play?: JourneyPlay };

const PLAY_LABEL: Record<JourneyPlay | "all", string> = {
  all: "All visits",
  started: "Started a puzzle",
  none: "Did not",
};

function href({ range, source, play }: View) {
  const params = new URLSearchParams({ range });
  if (source) params.set("source", source);
  if (play) params.set("play", play);
  return `/admin/journeys?${params}`;
}

const chip =
  "border-2 border-border px-3 py-1 font-display text-sm font-bold tracking-[0.04em] uppercase hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

function FilterNav({
  label,
  options,
}: {
  label: string;
  options: { label: string; href: string; current: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          prefetch={false}
          aria-current={option.current ? "page" : undefined}
          className={chip}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

function Puzzles({ keys }: { keys: string[] }) {
  if (keys.length === 0) return <>–</>;
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {keys.map((key) => (
        <li key={key} className="whitespace-nowrap">
          <Link href={`/admin/puzzles/${key}`} prefetch={false} className={adminLink}>
            {key}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Path({ visit }: { visit: Visit }) {
  if (visit.paths.length === 0) return <>–</>;
  return (
    <ol className="m-0 flex list-decimal flex-col gap-0.5 pl-5">
      {visit.paths.map((path, index) => (
        <li key={index} className="whitespace-nowrap">
          {path}
        </li>
      ))}
    </ol>
  );
}

export async function Journeys({ range, source, play }: View) {
  const visits = await settle("Visits", getAdminJourneys(range));
  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">Visits of visitors who accepted the cookie, newest first</h2>
      <RangeNav days={range} path="/admin/journeys" />
      <Read read={visits}>
        {(all) => {
          const summary = summariseSources(all);
          const shown = filterVisits(all, source, play);
          return (
            <>
              <p className="text-sm font-semibold">
                Only visitors who accepted the cookie are here, so these are a sample of the
                visitors the other pages count. A visit ends after {VISIT_GAP_MINUTES} minutes
                without a page or a play event. {rangeLabel(range)}: {formatCount(all.length)}{" "}
                visits.
              </p>
              <AdminTable
                caption="Where visits came from"
                head={["Source", "Visits", "Started a puzzle", "Solved one"]}
                empty="No visits in this range."
                rows={summary.map((row) => ({
                  key: row.source,
                  cells: [
                    row.source,
                    formatCount(row.visits),
                    `${formatCount(row.started)} (${percent(row.started, row.visits)})`,
                    `${formatCount(row.solved)} (${percent(row.solved, row.visits)})`,
                  ],
                }))}
              />
              <FilterNav
                label="Source"
                options={[undefined, ...summary.map((row) => row.source)].map((value) => ({
                  label: value ?? "Every source",
                  href: href({ range, source: value, play }),
                  current: value === source,
                }))}
              />
              <FilterNav
                label="Play"
                options={[undefined, "started" as const, "none" as const].map((value) => ({
                  label: PLAY_LABEL[value ?? "all"],
                  href: href({ range, source, play: value }),
                  current: value === play,
                }))}
              />
              {shown.length > JOURNEYS_LIMIT && (
                <p className="text-sm font-semibold">The first {JOURNEYS_LIMIT} are shown.</p>
              )}
              <AdminTable
                caption="Visits"
                head={["When", "Visitor", "Came from", "Pages", "Started", "Solved"]}
                empty="No visits match."
                rows={shown.slice(0, JOURNEYS_LIMIT).map((visit) => ({
                  key: `${visit.visitor}-${visit.startedAt}`,
                  cells: [
                    formatStamp(visit.startedAt),
                    <code key="v">{shortVisitor(visit.visitor)}</code>,
                    visit.source,
                    <Path key="p" visit={visit} />,
                    <Puzzles key="s" keys={visit.started} />,
                    <Puzzles key="o" keys={visit.solved} />,
                  ],
                }))}
              />
            </>
          );
        }}
      </Read>
    </div>
  );
}
