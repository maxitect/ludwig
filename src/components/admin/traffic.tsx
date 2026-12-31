import { Count, Tile } from "@/components/casebook/stat-tiles";
import {
  Notice,
  RangeNav,
  Read,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import { TimeChart } from "@/components/admin/time-chart";
import { longDay } from "@/components/casebook/chart-model";
import type { AdminRange } from "@/config/admin";
import { WEB_DIMENSIONS, type WebDimension } from "@/config/analytics";
import {
  getAdminGoLinks,
  getAdminTopPaths,
  getAdminTrafficCountries,
  getAdminTrafficDimensions,
  getAdminTrafficSeries,
} from "@/lib/data/admin-traffic";
import { Button } from "@/components/ui/button";
import { OWN_VISITS_FROM } from "@/config/analytics";
import { completeBuckets, partialNote } from "@/utils/admin-buckets";

const DIMENSION_TITLES: Record<WebDimension, { question: string; label: string; empty: string }> = {
  referrerHostname: { question: "Where do visitors come from?", label: "Referrer", empty: "Direct" },
  country: { question: "Which countries?", label: "Country", empty: "Unknown" },
  deviceType: { question: "Which devices?", label: "Device", empty: "Unknown" },
  osName: { question: "Which operating systems?", label: "Operating system", empty: "Unknown" },
  browserName: { question: "Which browsers?", label: "Browser", empty: "Unknown" },
  route: { question: "Which routes?", label: "Route", empty: "Unknown" },
};

type Row = { value: string; visitors: number; pageViews: number };

function Ranked({
  id,
  question,
  label,
  rows,
  note,
}: {
  id: string;
  question: string;
  label: string;
  rows: { label: string; visitors: number; pageViews: number }[];
  note?: string;
}) {
  return (
    <BarList
      id={id}
      question={question}
      rows={rows.map((row) => ({
        label: row.label,
        detail: `${row.pageViews} views · ${row.visitors} visitors`,
        bars: [{ name: "Page views", value: row.pageViews, tone: "foreground" }],
      }))}
      note={note}
      table={{
        caption: `Page views by ${label.toLowerCase()}`,
        head: [label, "Page views", "Visitors"],
        rows: rows.map((row) => [row.label, row.pageViews, row.visitors]),
      }}
    />
  );
}

function LeaveOut({
  range,
  without,
  countries,
}: {
  range: AdminRange;
  without?: string;
  countries: string[];
}) {
  const options = without && !countries.includes(without) ? [without, ...countries] : countries;
  return (
    <form action="/admin/traffic" className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="range" value={range} />
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Leave a country out of the totals and the chart
        <select
          key={without ?? ""}
          name="without"
          defaultValue={without ?? ""}
          className="h-10 border-2 border-border bg-card px-2 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring touch:h-11"
        >
          <option value="">None</option>
          {options.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" variant="secondary">
        Apply
      </Button>
    </form>
  );
}

export async function Traffic({ range, without }: { range: AdminRange; without?: string }) {
  const now = new Date();
  const [series, countries, paths, goLinks, dimensions] = await Promise.all([
    settle("Page views over time", getAdminTrafficSeries(range, now, undefined, without)),
    settle("Countries to leave out", getAdminTrafficCountries(range, now)),
    settle("Top paths", getAdminTopPaths(range, now)),
    settle("Tagged links", getAdminGoLinks(range, now)),
    settle("Referrers, countries and devices", getAdminTrafficDimensions(range, now)),
  ]);

  const stillCounted = without
    ? `Still counts ${without}: these are stored without their country.`
    : undefined;
  const noted = (note?: string) => [note, stillCounted].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Traffic, {rangeLabel(range)}</h2>
      <RangeNav days={range} path="/admin/traffic" keep={without ? { without } : undefined} />
      <Read read={countries}>
        {(value) => <LeaveOut range={range} without={without} countries={value} />}
      </Read>
      {without && (
        <Notice title={`${without} is left out`}>
          The totals and the chart below leave out its visitors and page views. Pages, referrers
          and devices are stored without their country, so they still count it.
        </Notice>
      )}
      <p className="text-xs font-semibold">
        From {longDay(OWN_VISITS_FROM)}, views of /admin are not sent, and nothing is sent from a
        browser switched off on the Overview. What was counted before stays as it was.
      </p>
      <Read read={series}>
        {({ bucket, end, points, coverage }) =>
          coverage.days === 0 ? (
            <Notice title="No page views stored">
              The history holds no day in this range. It is filled each morning from Vercel Web
              Analytics and, once, from the archive.
            </Notice>
          ) : (
            <>
              <p className="text-xs font-semibold">
                Figures run to {longDay(end)}, the last day stored.
              </p>
              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <Tile label="Page views">
                  <Count
                    value={points.reduce((sum, { pageViews }) => sum + (pageViews ?? 0), 0)}
                    className="font-display text-4xl font-bold"
                  />
                </Tile>
                <Tile label="Daily visitors, summed">
                  <Count
                    value={points.reduce((sum, { visitors }) => sum + (visitors ?? 0), 0)}
                    className="font-display text-4xl font-bold"
                  />
                  <dd className="text-xs font-semibold">
                    A visitor who returns on another day counts again.
                  </dd>
                </Tile>
                <Tile label="Days stored">
                  <Count value={coverage.days} className="font-display text-4xl font-bold" />
                  <dd className="text-xs font-semibold">
                    {coverage.first} to {coverage.last}
                  </dd>
                </Tile>
              </dl>
              <TimeChart
                id="chart-admin-traffic"
                question="How many page views and visitors?"
                ariaLabel={`Page views and visitors per ${bucket}.`}
                bucket={bucket}
                series={[
                  { name: "Page views", tone: "foreground" },
                  { name: "Visitors", tone: "primary" },
                ]}
                points={completeBuckets(points, end, bucket).map(({ day, pageViews, visitors }) => ({
                  day,
                  values: [pageViews, visitors],
                }))}
                caption={`Page views and visitors per London ${bucket}`}
                note={`Visitors are the sum of each day's visitors. A ${bucket} with nothing stored is a gap.${partialNote(points, end, bucket)}`}
              />
            </>
          )
        }
      </Read>
      <div className="grid gap-4 lg:grid-cols-2">
        <Read read={paths}>
          {(rows) => (
            <Ranked
              id="chart-admin-paths"
              question="Which pages are read most?"
              label="Path"
              rows={rows.map((row) => ({ ...row, label: row.path }))}
              note={noted("Each day keeps its top 100 paths, the API's cap, and adds up the rest as one row, Others.")}
            />
          )}
        </Read>
        <Read read={goLinks}>
          {(rows) => (
            <Ranked
              id="chart-admin-go"
              question="Which tagged links bring visits?"
              label="Link"
              rows={rows.map((row) => ({ ...row, label: row.path }))}
              note={noted("The /go/ links, each a landing path of its own.")}
            />
          )}
        </Read>
      </div>
      <Read read={dimensions}>
        {(byDimension) => (
          <div className="grid gap-4 lg:grid-cols-2">
            {WEB_DIMENSIONS.map((key) => {
              const { question, label, empty } = DIMENSION_TITLES[key];
              return (
                <Ranked
                  key={key}
                  id={`chart-admin-${key}`}
                  question={question}
                  label={label}
                  note={key === "country" ? undefined : stillCounted}
                  rows={byDimension[key].map((row: Row) => ({ ...row, label: row.value || empty }))}
                />
              );
            })}
          </div>
        )}
      </Read>
      <p className="text-xs font-semibold">
        Each day keeps its top 100 values of each dimension, the API&apos;s cap.
      </p>
    </div>
  );
}
