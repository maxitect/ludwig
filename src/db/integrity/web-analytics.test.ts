import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  webDailyDimensionValues,
  webDailyPaths,
  webDailyTotals,
} from "@/db/schema";
import { upsertWebDimensions } from "@/lib/data/web-analytics";
import { pgErrorCode, rolledBack, type Tx } from "./harness";

const CHECK_VIOLATION = "23514";
const FK_VIOLATION = "23503";
const DAY = "2026-12-01";

async function setUp(tx: Tx) {
  await upsertWebDimensions(tx);
  await tx.delete(webDailyTotals).where(sql`${webDailyTotals.day} = ${DAY}::date`);
  await tx.insert(webDailyTotals).values({ day: DAY, visitors: 1, pageViews: 2 });
}

const counts = { visitors: 1, pageViews: 2 };

describe("web analytics history", () => {
  it("accepts a day with its paths and dimension values", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx.insert(webDailyPaths).values({ day: DAY, path: "/", ...counts });
        await tx
          .insert(webDailyDimensionValues)
          .values({ day: DAY, dimensionKey: "referrerHostname", value: "", ...counts });
      }),
    ).toBeUndefined();
  });

  it("rejects negative visitors or page views", async () => {
    for (const insert of [
      (tx: Tx) => tx.insert(webDailyTotals).values({ day: "2026-12-02", visitors: -1, pageViews: 0 }),
      (tx: Tx) => tx.insert(webDailyTotals).values({ day: "2026-12-02", visitors: 0, pageViews: -1 }),
      (tx: Tx) => tx.insert(webDailyPaths).values({ day: DAY, path: "/", visitors: -1, pageViews: 0 }),
      (tx: Tx) => tx.insert(webDailyPaths).values({ day: DAY, path: "/", visitors: 0, pageViews: -1 }),
      (tx: Tx) =>
        tx.insert(webDailyDimensionValues).values({ day: DAY, dimensionKey: "country", value: "GB", visitors: -1, pageViews: 0 }),
      (tx: Tx) =>
        tx.insert(webDailyDimensionValues).values({ day: DAY, dimensionKey: "country", value: "GB", visitors: 0, pageViews: -1 }),
    ]) {
      expect(
        await pgErrorCode(async (tx) => {
          await setUp(tx);
          await insert(tx);
        }),
      ).toBe(CHECK_VIOLATION);
    }
  });

  it("rejects a path or value for a day with no total, and a dimension outside the lookup", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx.insert(webDailyPaths).values({ day: "2026-12-03", path: "/", ...counts });
      }),
    ).toBe(FK_VIOLATION);
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx
          .insert(webDailyDimensionValues)
          .values({ day: "2026-12-03", dimensionKey: "country", value: "GB", ...counts });
      }),
    ).toBe(FK_VIOLATION);
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx
          .insert(webDailyDimensionValues)
          .values({ day: DAY, dimensionKey: "utmSource", value: "x", ...counts });
      }),
    ).toBe(FK_VIOLATION);
  });

  it("deleting a day's total deletes its paths and values", async () => {
    const left = await rolledBack(async (tx) => {
      await setUp(tx);
      await tx.insert(webDailyPaths).values({ day: DAY, path: "/", ...counts });
      await tx
        .insert(webDailyDimensionValues)
        .values({ day: DAY, dimensionKey: "country", value: "GB", ...counts });
      await tx.delete(webDailyTotals).where(sql`${webDailyTotals.day} = ${DAY}::date`);
      const { rows } = await tx.execute<{ n: number }>(sql`
        select ((select count(*) from web_daily_paths where day = ${DAY}::date)
              + (select count(*) from web_daily_dimension_values where day = ${DAY}::date))::integer as n
      `);
      return rows[0].n;
    });
    expect(left).toBe(0);
  });
});
