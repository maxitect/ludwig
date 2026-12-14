import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  searchDailyDimensionValues,
  searchDailyPages,
  searchDailyQueries,
  searchDailyTotals,
  searchIndexPages,
  searchSitemapContents,
  searchSitemapDays,
} from "@/db/schema";
import { pgErrorCode, rolledBack, type Tx } from "./harness";

const CHECK_VIOLATION = "23514";
const FK_VIOLATION = "23503";
const DAY = "2026-12-01";
const OTHER_DAY = "2026-12-02";

const figures = { clicks: 1, impressions: 2, position: 3.5 };
const sitemap = { isPending: false, errors: 0, warnings: 0 };

async function setUp(tx: Tx) {
  await tx.delete(searchDailyTotals);
  await tx.delete(searchSitemapDays);
  await tx.delete(searchIndexPages);
  await tx.insert(searchDailyTotals).values({ day: DAY, ...figures });
  await tx.insert(searchSitemapDays).values({ day: DAY, ...sitemap });
}

const children = [
  (tx: Tx, day: string, over: object) =>
    tx.insert(searchDailyQueries).values({ day, query: "made-up", ...figures, ...over }),
  (tx: Tx, day: string, over: object) =>
    tx.insert(searchDailyPages).values({ day, path: "/", ...figures, ...over }),
  (tx: Tx, day: string, over: object) =>
    tx
      .insert(searchDailyDimensionValues)
      .values({ day, dimension: "country", value: "gbr", ...figures, ...over }),
];

const rejects = async (insert: (tx: Tx) => Promise<unknown>) =>
  pgErrorCode(async (tx) => {
    await setUp(tx);
    await insert(tx);
  });

describe("search console tables", () => {
  it("accepts a day with its rows, a sitemap reading and both kinds of index row", async () => {
    expect(
      await rejects(async (tx) => {
        for (const insert of children) await insert(tx, DAY, {});
        await tx.insert(searchSitemapContents).values({ day: DAY, type: "web", submitted: 1 });
        await tx.insert(searchIndexPages).values([
          { path: "/a" },
          { path: "/b", verdict: "PASS", coverageState: "Indexed", checkedAt: new Date() },
        ]);
      }),
    ).toBeUndefined();
  });

  it("rejects negative figures", async () => {
    for (const over of [{ clicks: -1 }, { impressions: -1 }, { position: -1 }]) {
      expect(await rejects((tx) => tx.insert(searchDailyTotals).values({ day: OTHER_DAY, ...figures, ...over }))).toBe(
        CHECK_VIOLATION,
      );
      for (const insert of children) {
        expect(await rejects((tx) => insert(tx, DAY, over))).toBe(CHECK_VIOLATION);
      }
    }
    for (const over of [{ errors: -1 }, { warnings: -1 }]) {
      expect(await rejects((tx) => tx.insert(searchSitemapDays).values({ day: OTHER_DAY, ...sitemap, ...over }))).toBe(
        CHECK_VIOLATION,
      );
    }
    expect(
      await rejects((tx) => tx.insert(searchSitemapContents).values({ day: DAY, type: "web", submitted: -1 })),
    ).toBe(CHECK_VIOLATION);
  });

  it("rejects a row for a day with no total or no sitemap reading", async () => {
    for (const insert of children) {
      expect(await rejects((tx) => insert(tx, OTHER_DAY, {}))).toBe(FK_VIOLATION);
    }
    expect(
      await rejects((tx) => tx.insert(searchSitemapContents).values({ day: OTHER_DAY, type: "web", submitted: 1 })),
    ).toBe(FK_VIOLATION);
  });

  it("rejects an index row that is half checked", async () => {
    for (const row of [
      { verdict: "PASS" as const },
      { coverageState: "Indexed" },
      { checkedAt: new Date() },
      { googleCanonical: "https://made-up.example/" },
      { lastCrawledAt: new Date() },
    ]) {
      expect(await rejects((tx) => tx.insert(searchIndexPages).values({ path: "/a", ...row }))).toBe(CHECK_VIOLATION);
    }
  });

  it("removes a day's rows with the day", async () => {
    const left = await rolledBack(async (tx) => {
      await setUp(tx);
      for (const insert of children) await insert(tx, DAY, {});
      await tx.insert(searchSitemapContents).values({ day: DAY, type: "web", submitted: 1 });
      await tx.delete(searchDailyTotals);
      await tx.delete(searchSitemapDays);
      const { rows } = await tx.execute<{ n: number }>(sql`
        select ((select count(*) from search_daily_queries) + (select count(*) from search_daily_pages)
              + (select count(*) from search_daily_dimension_values)
              + (select count(*) from search_sitemap_contents))::integer as n
      `);
      return rows[0].n;
    });
    expect(left).toBe(0);
  });
});
