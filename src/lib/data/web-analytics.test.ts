import { describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { rolledBack, type Tx } from "@/db/integrity/harness";
import type { WebBy, WebRow } from "@/lib/vercel-analytics";
import {
  importWebAnalytics,
  lastCompleteWebDay,
  upsertWebDimensions,
  webDaysToImport,
} from "./web-analytics";

/** 09:00 on 11 December 2026 in London: the last complete day is the 10th. */
const NOW = new Date("2026-12-11T09:00:00Z");

const row = (extra: Partial<WebRow>): WebRow => ({ visitors: 2, pageviews: 5, ...extra });
/** A fetcher that answers every day with one total, one path and one value per dimension, and counts its calls. */
function fetcher() {
  const calls: { day: string; by: WebBy }[] = [];
  const fetchRows = async (day: string, by: WebBy) => {
    calls.push({ day, by });
    if (by === "day") return [row({})];
    if (by === "requestPath") return [row({ requestPath: "/", pageviews: 4 }), row({ requestPath: "/go/print" })];
    return [row({ [by]: by === "referrerHostname" ? "" : "x" })];
  };
  return { calls, fetchRows };
}

const counts = async (tx: Tx) => {
  const { rows } = await tx.execute<{ totals: number; paths: number; dims: number }>(sql`
    select (select count(*) from web_daily_totals)::integer as totals,
           (select count(*) from web_daily_paths)::integer as paths,
           (select count(*) from web_daily_dimension_values)::integer as dims
  `);
  return rows[0];
};

describe("webDaysToImport", () => {
  it("runs from the day after the last stored one to the last complete one", () => {
    expect(lastCompleteWebDay(NOW)).toBe("2026-12-10");
    expect(webDaysToImport("2026-12-07", NOW)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
    expect(webDaysToImport("2026-12-10", NOW)).toEqual([]);
  });

  it("never reaches before the API's 31 days or the day analytics went live", () => {
    expect(webDaysToImport(null, NOW)).toHaveLength(14);
    expect(webDaysToImport(null, NOW)[0]).toBe("2026-11-27");
    const later = new Date("2027-03-01T09:00:00Z");
    expect(webDaysToImport(null, later)).toHaveLength(31);
    expect(webDaysToImport("2026-12-01", later)).toHaveLength(31);
  });

  it("treats a day as complete only when both its UTC and London days are over", () => {
    expect(lastCompleteWebDay(new Date("2026-07-10T23:30:00Z"))).toBe("2026-07-09");
  });
});

describe("importWebAnalytics", () => {
  it("stores each complete day, and a second run adds nothing", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertWebDimensions(tx);
      await tx.execute(sql`delete from web_daily_totals`);
      const { fetchRows, calls } = fetcher();
      const first = await importWebAnalytics(NOW, tx, "token", fetchRows);
      const afterFirst = await counts(tx);
      const callsAfterFirst = calls.length;
      const second = await importWebAnalytics(NOW, tx, "token", fetchRows);
      return { first, second, afterFirst, afterSecond: await counts(tx), extraCalls: calls.length - callsAfterFirst };
    });
    expect(result.first).toEqual({ imported: 14 });
    expect(result.afterFirst).toEqual({ totals: 14, paths: 28, dims: 84 });
    expect(result.second).toEqual({ imported: 0 });
    expect(result.afterSecond).toEqual(result.afterFirst);
    expect(result.extraCalls).toBe(0);
  });

  it("catches up a missed day", async () => {
    const days = await rolledBack(async (tx) => {
      await upsertWebDimensions(tx);
      await tx.execute(sql`delete from web_daily_totals`);
      await importWebAnalytics(new Date("2026-12-08T09:00:00Z"), tx, "token", fetcher().fetchRows);
      await importWebAnalytics(NOW, tx, "token", fetcher().fetchRows);
      const { rows } = await tx.execute<{ day: string }>(
        sql`select day::text from web_daily_totals order by day desc limit 4`,
      );
      return rows.map(({ day }) => day);
    });
    expect(days).toEqual(["2026-12-10", "2026-12-09", "2026-12-08", "2026-12-07"]);
  });

  it("logs and skips without a token, and never prints one", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const network = vi.spyOn(globalThis, "fetch");
    const result = await rolledBack((tx) => importWebAnalytics(NOW, tx));
    expect(result).toEqual({ skipped: "no token" });
    expect(network).not.toHaveBeenCalled();
    network.mockRestore();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("VERCEL_ANALYTICS_TOKEN is not set"));
    log.mockRestore();
  });

  it("replaces a day's rows on a re-fetch, so a changed day is corrected", async () => {
    const paths = await rolledBack(async (tx) => {
      await upsertWebDimensions(tx);
      await tx.execute(sql`delete from web_daily_totals`);
      await importWebAnalytics(NOW, tx, "token", fetcher().fetchRows);
      await tx.execute(sql`delete from web_daily_totals where day = '2026-12-10'`);
      await importWebAnalytics(NOW, tx, "token", async (_, by) =>
        by === "requestPath" ? [row({ requestPath: "/only" })] : by === "day" ? [row({})] : [],
      );
      const { rows } = await tx.execute<{ path: string }>(
        sql`select path from web_daily_paths where day = '2026-12-10'`,
      );
      return rows.map(({ path }) => path);
    });
    expect(paths).toEqual(["/only"]);
  });
});
