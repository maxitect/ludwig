import { Count, Tile } from "@/components/casebook/stat-tiles";
import { Read, formatCount, percent, settle } from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import { TimeChart } from "@/components/admin/time-chart";
import type { AdminRange } from "@/config/admin";
import {
  getAdminAppLaunches,
  getAdminAppTotals,
  getAdminAppVisitors,
} from "@/lib/data/admin-overview";

const perVisitor = (solves: number, visitors: number) =>
  visitors === 0 ? "–" : (solves / visitors).toFixed(1);

export async function InstalledApp({ range, now }: { range: AdminRange; now: Date }) {
  const [totals, launches, visitors] = await Promise.all([
    settle("The installed app", getAdminAppTotals(range, now)),
    settle("App launches", getAdminAppLaunches(range, now)),
    settle("Visitors who opened the app", getAdminAppVisitors(range, now)),
  ]);

  return (
    <section aria-labelledby="installed-app" className="flex flex-col gap-4">
      <h3 id="installed-app" className="font-display text-2xl font-bold tracking-[0.04em] uppercase">
        Installed app
      </h3>
      <Read read={totals}>
        {(value) => (
          <>
            <Funnel totals={value} />
            <Split totals={value} />
          </>
        )}
      </Read>
      <Read read={launches}>
        {({ bucket, points }) => (
          <TimeChart
            id="chart-admin-app-launches"
            question="How often is the app opened?"
            ariaLabel={`Launches of the installed app per ${bucket}.`}
            bucket={bucket}
            series={[{ name: "Launches", tone: "primary" }]}
            points={points.map(({ day, launches: count }) => ({ day, values: [count] }))}
            caption={`Launches of the installed app per London ${bucket}`}
            note="One a launch: a reload or a move within the app is not counted."
          />
        )}
      </Read>
      <Read read={visitors}>{(value) => <Visitors visitors={value} />}</Read>
    </section>
  );
}

type Totals = Awaited<ReturnType<typeof getAdminAppTotals>>;

function Funnel({ totals }: { totals: Totals }) {
  const small = "font-display text-4xl font-bold";
  const note = "text-xs font-semibold";
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Tile label="Offers shown">
        <Count value={totals.offered} className={small} />
        <dd className={note}>The line after a solve. The menu and footer items are not counted.</dd>
      </Tile>
      <Tile label="Prompts opened">
        <Count value={totals.prompted} className={small} />
        <dd className={note}>
          {percent(totals.prompted, totals.offered)} of offers. Presses in the menu and footer count here too, so this can
          pass 100%.
        </dd>
      </Tile>
      <Tile label="Installs">
        <Count value={totals.installed} className={small} />
        <dd className={note}>
          {percent(totals.installed, totals.prompted)} of prompts. Android and desktop Chromium only: iPhone, iPad and
          Safari report no install, and their opened steps count as prompts.
        </dd>
      </Tile>
    </dl>
  );
}

function Split({ totals }: { totals: Totals }) {
  const rows = [
    { label: "Starts", app: totals.appStarts, browser: totals.browserStarts },
    { label: "Solves", app: totals.appSolves, browser: totals.browserSolves },
  ];
  return (
    <BarList
      id="chart-admin-app-split"
      question="Installed app or browser?"
      rows={rows.map(({ label, app, browser }) => ({
        label,
        detail: `App ${formatCount(app)} (${percent(app, app + browser)}) · Browser ${formatCount(browser)}`,
        bars: [
          { name: "Installed app", value: app, tone: "primary" },
          { name: "Browser", value: browser, tone: "foreground" },
        ],
      }))}
      note="Play recorded before the installed app was counted reads as browser."
      table={{
        caption: "Starts and solves from the installed app and the browser",
        head: ["Play", "Installed app", "Browser", "App share"],
        rows: rows.map(({ label, app, browser }) => [label, app, browser, percent(app, app + browser)]),
      }}
    />
  );
}

function Visitors({ visitors }: { visitors: Awaited<ReturnType<typeof getAdminAppVisitors>> }) {
  const groups = [
    { label: "Opened the app", count: visitors.openers, solves: visitors.openerSolves },
    { label: "Never opened it", count: visitors.others, solves: visitors.otherSolves },
  ];
  return (
    <BarList
      id="chart-admin-app-visitors"
      question="Do people who install play more?"
      rows={groups.map(({ label, count, solves }) => ({
        label,
        detail: `${formatCount(count)} visitors · ${perVisitor(solves, count)} solves each`,
        bars: [{ name: "Solves a visitor", value: count === 0 ? 0 : solves / count, tone: "foreground" }],
      }))}
      note={`Visitors who accepted the cookie and were seen in this range. ${formatCount(visitors.firstOpened)} of them first opened the app in it. On iPhone and iPad that first opening is only an estimate of an install: the app can keep its own storage, and someone who has not accepted there is not counted.`}
      table={{
        caption: "Consenting visitors by whether they have opened the installed app",
        head: ["Visitors", "Count", "Solves", "Solves each"],
        rows: groups.map(({ label, count, solves }) => [label, count, solves, perVisitor(solves, count)]),
      }}
    />
  );
}
