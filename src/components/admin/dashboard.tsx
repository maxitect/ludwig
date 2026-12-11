import Link from "next/link";
import { ADMIN_PATH, ADMIN_RANGES, type AdminRange } from "@/config/admin";
import { VERCEL_ANALYTICS_URL } from "@/config/site";
import { Count, Tile } from "@/components/casebook/stat-tiles";
import { plural } from "@/components/casebook/chart-model";
import {
  getAdminAudience,
  getAdminDaily,
  getAdminFunnel,
  getAdminTiles,
  getAdminTopPuzzles,
  getAdminTypes,
} from "@/lib/data/admin";
import { BarList, type BarRow } from "./bar-list";
import { DailyChart } from "./daily-chart";

const percent = (part: number, whole: number) =>
  whole === 0 ? "–" : `${Math.round((part / whole) * 100)}%`;

function Failed({ what }: { what: string }) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-1 border-2 border-destructive bg-card p-4"
    >
      <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
        {what}
      </h3>
      <p className="text-sm font-semibold">
        This could not be read. Reload the page to try again.
      </p>
    </section>
  );
}

/** Each read runs on its own, so one that fails costs only its own chart. */
async function settle<T>(what: string, read: Promise<T>) {
  try {
    return { what, value: await read, failed: false as const };
  } catch (error) {
    console.error(`admin: ${what}`, error);
    return { what, value: null, failed: true as const };
  }
}

export function RangeNav({ days }: { days: AdminRange }) {
  return (
    <nav aria-label="Range" className="flex flex-wrap gap-2">
      {ADMIN_RANGES.map((range) => (
        <Link
          key={range}
          href={`${ADMIN_PATH}?range=${range}`}
          prefetch={false}
          aria-current={range === days ? "page" : undefined}
          className="border-2 border-border px-3 py-1 font-display text-sm font-bold tracking-[0.04em] uppercase hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {range} days
        </Link>
      ))}
    </nav>
  );
}

export async function Dashboard({ days }: { days: AdminRange }) {
  const now = new Date();
  const [tiles, daily, types, puzzles, funnel, audience] = await Promise.all([
    settle("Totals", getAdminTiles(days, now)),
    settle("Plays per day", getAdminDaily(days, now)),
    settle("Plays by type", getAdminTypes(days, now)),
    settle("Most played puzzles", getAdminTopPuzzles(days, now)),
    settle("Landing to start to solve", getAdminFunnel(days, now)),
    settle("Country and device", getAdminAudience(days, now)),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">The last {days} days</h2>
      <RangeNav days={days} />
      {tiles.failed ? (
        <Failed what={tiles.what} />
      ) : (
        <TileGrid tiles={tiles.value} />
      )}
      {tiles.value &&
      tiles.value.starts + tiles.value.solves + tiles.value.hints + tiles.value.shares === 0 ? (
        <section className="border-2 border-border bg-card p-4">
          <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
            No events yet
          </h3>
          <p className="text-sm font-semibold">
            Nothing was played in the last {days} days. Events are recorded on
            production only.
          </p>
        </section>
      ) : (
        <>
          {daily.failed ? <Failed what={daily.what} /> : <DailyChart days={daily.value} />}
          <div className="grid gap-4 lg:grid-cols-2">
            {types.failed ? (
              <Failed what={types.what} />
            ) : (
              <TypeBars rows={types.value} />
            )}
            {puzzles.failed ? (
              <Failed what={puzzles.what} />
            ) : (
              <PuzzleBars rows={puzzles.value} />
            )}
          </div>
          {funnel.failed ? (
            <Failed what={funnel.what} />
          ) : (
            <FunnelBars rows={funnel.value} />
          )}
          {audience.failed ? (
            <Failed what={audience.what} />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <CountryBars rows={audience.value.countries} />
              <DeviceBars rows={audience.value.devices} />
            </div>
          )}
        </>
      )}
      <p className="text-sm font-semibold">
        Page views and referrers are in{" "}
        <a
          href={VERCEL_ANALYTICS_URL}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Vercel Web Analytics
        </a>
        .
      </p>
    </div>
  );
}

function TileGrid({ tiles }: { tiles: Awaited<ReturnType<typeof getAdminTiles>> }) {
  const counts = [
    ["Starts", tiles.starts],
    ["Solves", tiles.solves],
    ["Hints", tiles.hints],
    ["Shares", tiles.shares],
    ["New accounts", tiles.newAccounts],
  ] as const;
  const small = "font-display text-4xl font-bold";
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {counts.map(([label, value]) => (
        <Tile key={label} label={label}>
          <Count value={value} className={small} />
        </Tile>
      ))}
      <Tile label="From consenting visitors">
        <dd className={small}>{percent(tiles.consentedPlay, tiles.play)}</dd>
        <dd className="text-xs font-semibold">of starts and solves</dd>
      </Tile>
    </dl>
  );
}

function TypeBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminTypes>> }) {
  return (
    <BarList
      id="chart-admin-types"
      question="Which types are played?"
      stacked
      rows={rows.map((row): BarRow => {
        const starts = row.signedInStarts + row.signedOutStarts;
        const solves = row.signedInSolves + row.signedOutSolves;
        return {
          label: row.name,
          detail: `${starts} starts · ${solves} solves · ${percent(solves, starts)}`,
          bars: [
            { name: "Signed out starts", value: row.signedOutStarts, tone: "foreground" },
            { name: "Signed in starts", value: row.signedInStarts, tone: "primary" },
          ],
        };
      })}
      note="Bar length is starts. After the dot: solves and completion rate."
      table={{
        caption: "Starts, solves and completion rate by type, signed out and signed in",
        head: ["Type", "Starts out", "Solves out", "Rate out", "Starts in", "Solves in", "Rate in"],
        rows: rows.map((r) => [
          r.name,
          r.signedOutStarts,
          r.signedOutSolves,
          percent(r.signedOutSolves, r.signedOutStarts),
          r.signedInStarts,
          r.signedInSolves,
          percent(r.signedInSolves, r.signedInStarts),
        ]),
      }}
    />
  );
}

function PuzzleBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminTopPuzzles>> }) {
  return (
    <BarList
      id="chart-admin-puzzles"
      question="Which puzzles are played most?"
      rows={rows.map((row) => ({
        label: `${row.title} (${row.typeName})`,
        detail: `${row.starts} starts · ${row.solves} solves`,
        bars: [
          { name: "Starts", value: row.starts, tone: "foreground" },
          { name: "Solves", value: row.solves, tone: "primary" },
        ],
      }))}
      table={{
        caption: "Most played puzzles",
        head: ["Puzzle", "Type", "Starts", "Solves"],
        rows: rows.map((r) => [r.title, r.typeName, r.starts, r.solves]),
      }}
    />
  );
}

function FunnelBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminFunnel>> }) {
  const name = (source: string, campaign: string) =>
    campaign ? `${source} / ${campaign}` : source;
  return (
    <BarList
      id="chart-admin-funnel"
      question="Which links lead to a solve?"
      rows={rows.map((row) => ({
        label: name(row.source, row.campaign),
        detail: `${plural(row.landings, "visitor")} · ${row.starts} started · ${row.solves} solved`,
        bars: [
          { name: "Landed", value: row.landings, tone: "foreground" },
          { name: "Started", value: row.starts, tone: "primary" },
          { name: "Solved", value: row.solves, tone: "foreground" },
        ],
      }))}
      note="Consenting visitors only: a landing can be tied to what the visitor does next only through its cookie."
      table={{
        caption: "Landing, start and solve per campaign, consenting visitors",
        head: ["Campaign", "Landed", "Started", "Solved"],
        rows: rows.map((r) => [name(r.source, r.campaign), r.landings, r.starts, r.solves]),
      }}
    />
  );
}

function CountryBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminAudience>>["countries"] }) {
  return (
    <BarList
      id="chart-admin-countries"
      question="Where are starts from?"
      rows={rows.map(({ country, starts }) => ({
        label: country ?? "Unknown",
        detail: plural(starts, "start"),
        bars: [{ name: "Starts", value: starts, tone: "foreground" }],
      }))}
      table={{
        caption: "Starts by country",
        head: ["Country", "Starts"],
        rows: rows.map(({ country, starts }) => [country ?? "Unknown", starts]),
      }}
    />
  );
}

function DeviceBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminAudience>>["devices"] }) {
  return (
    <BarList
      id="chart-admin-devices"
      question="Which devices start?"
      rows={rows.map(({ device, starts }) => ({
        label: device,
        detail: plural(starts, "start"),
        bars: [{ name: "Starts", value: starts, tone: "foreground" }],
      }))}
      table={{
        caption: "Starts by device",
        head: ["Device", "Starts"],
        rows: rows.map(({ device, starts }) => [device, starts]),
      }}
    />
  );
}
