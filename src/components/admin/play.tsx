import { Count, Tile } from "@/components/casebook/stat-tiles";
import { plural } from "@/components/casebook/chart-model";
import {
  Notice,
  PlayNote,
  RangeNav,
  Read,
  percent,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import type { AdminRange } from "@/config/admin";
import {
  getAdminAudience,
  getAdminDaily,
  getAdminFunnel,
  getAdminTiles,
  getAdminTypes,
  getAdminTopPuzzles,
} from "@/lib/data/admin";
import { BarList, type BarRow } from "./bar-list";
import { TimeChart } from "./time-chart";

export async function Play({ range }: { range: AdminRange }) {
  const now = new Date();
  const [tiles, daily, types, puzzles, funnel, audience] = await Promise.all([
    settle("Prints", getAdminTiles(range, now)),
    settle("Plays per day", getAdminDaily(range, now)),
    settle("Plays by type", getAdminTypes(range, now)),
    settle("Most played puzzles", getAdminTopPuzzles(range, now)),
    settle("Landing to start to solve", getAdminFunnel(range, now)),
    settle("Country and device", getAdminAudience(range, now)),
  ]);
  const empty =
    !daily.failed && daily.value.points.every(({ starts, solves }) => starts + solves === 0);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Play, {rangeLabel(range)}</h2>
      <RangeNav days={range} path="/admin/play" />
      <PlayNote />
      <Read read={tiles}>
        {({ prints }) => (
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Tile label="Prints">
              <Count value={prints} className="font-display text-4xl font-bold" />
            </Tile>
          </dl>
        )}
      </Read>
      {empty ? (
        <Notice title="No plays yet">
          Nothing was started or solved in this range. Events are recorded on production only.
        </Notice>
      ) : (
        <>
          <Read read={daily}>
            {({ bucket, points }) => (
              <TimeChart
                id="chart-admin-daily"
                question={`How much is played each ${bucket}?`}
                ariaLabel={`Starts and solves per ${bucket}.`}
                bucket={bucket}
                series={[
                  { name: "Starts", tone: "foreground" },
                  { name: "Solves", tone: "primary" },
                ]}
                points={points.map(({ day, starts, solves }) => ({ day, values: [starts, solves] }))}
                caption={`Starts and solves per London ${bucket}`}
              />
            )}
          </Read>
          <div className="grid gap-4 lg:grid-cols-2">
            <Read read={types}>{(rows) => <TypeBars rows={rows} />}</Read>
            <Read read={puzzles}>{(rows) => <PuzzleBars rows={rows} />}</Read>
          </div>
          <Read read={types}>{(rows) => <ShareBars rows={rows} />}</Read>
          <Read read={funnel}>{(rows) => <FunnelBars rows={rows} />}</Read>
          <Read read={audience}>
            {({ countries, devices }) => (
              <div className="grid gap-4 lg:grid-cols-2">
                <CountryBars rows={countries} />
                <DeviceBars rows={devices} />
              </div>
            )}
          </Read>
        </>
      )}
    </div>
  );
}

function TypeBars({ rows: all }: { rows: Awaited<ReturnType<typeof getAdminTypes>> }) {
  const rows = all.filter(
    (row) => row.signedInStarts + row.signedOutStarts + row.signedInSolves + row.signedOutSolves > 0,
  );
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
      note="Bar length is starts. After the dot: solves and completion rate. A puzzle started signed out and finished after signing in counts its start signed out and its solve signed in."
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

function ShareBars({ rows }: { rows: Awaited<ReturnType<typeof getAdminTypes>> }) {
  const solvesOf = (row: (typeof rows)[number]) => row.signedInSolves + row.signedOutSolves;
  const total = {
    name: "All types",
    solves: rows.reduce((sum, row) => sum + solvesOf(row), 0),
    shares: rows.reduce((sum, row) => sum + row.shares, 0),
  };
  const lines = [
    total,
    ...rows.map((row) => ({ name: row.name, solves: solvesOf(row), shares: row.shares })),
  ];
  return (
    <BarList
      id="chart-admin-shares"
      question="How often is a solve shared?"
      rows={lines.map(({ name, solves, shares }) => ({
        label: name,
        detail: `${shares} shares · ${solves} solves · ${percent(shares, solves)}`,
        bars: [
          { name: "Solves", value: solves, tone: "foreground" },
          { name: "Shares", value: shares, tone: "primary" },
        ],
      }))}
      note="Shares per solve, overall and by type. After the dot: shares, solves and shares per solve. Every share counts, so one solve shared twice counts two."
      table={{
        caption: "Shares, solves and shares per solve, overall and by type",
        head: ["Type", "Shares", "Solves", "Shares per solve"],
        rows: lines.map(({ name, solves, shares }) => [name, shares, solves, percent(shares, solves)]),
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
          { name: "Landed", value: row.landings, tone: "outline" },
          { name: "Started", value: row.starts, tone: "foreground" },
          { name: "Solved", value: row.solves, tone: "primary" },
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
