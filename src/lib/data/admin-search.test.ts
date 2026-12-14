import { describe, expect, it, vi } from "vitest";
import {
  searchDailyDimensionValues,
  searchDailyPages,
  searchDailyQueries,
  searchDailyTotals,
  searchIndexPages,
  searchSitemapContents,
  searchSitemapDays,
} from "@/db/schema";
import { rolledBack, type Tx } from "@/db/integrity/harness";

vi.mock("@/lib/data/user", () => ({ requireAdmin: async () => {} }));
const {
  getAdminIndexCoverage,
  getAdminSearchDimensions,
  getAdminSearchPages,
  getAdminSearchQueries,
  getAdminSearchSeries,
  getAdminSitemapStatus,
} = await import("./admin-search");

const NOW = new Date("2026-12-14T12:00:00Z");

async function setUp(tx: Tx) {
  await tx.delete(searchDailyTotals);
  await tx.delete(searchSitemapDays);
  await tx.delete(searchIndexPages);
  await tx.insert(searchDailyTotals).values([
    { day: "2026-12-10", clicks: 1, impressions: 10, position: 2 },
    { day: "2026-12-11", clicks: 3, impressions: 30, position: 6 },
    { day: "2026-10-01", clicks: 100, impressions: 100, position: 1 },
  ]);
  await tx.insert(searchDailyQueries).values([
    { day: "2026-12-10", query: "made-up a", clicks: 1, impressions: 4, position: 9 },
    { day: "2026-12-11", query: "made-up a", clicks: 1, impressions: 4, position: 3 },
    { day: "2026-12-11", query: "made-up b", clicks: 0, impressions: 20, position: 1 },
  ]);
  await tx.insert(searchDailyPages).values([
    { day: "2026-12-10", path: "/gears", clicks: 1, impressions: 4, position: 2 },
  ]);
  await tx.insert(searchDailyDimensionValues).values([
    { day: "2026-12-10", dimension: "device", value: "MOBILE", clicks: 1, impressions: 4, position: 2 },
    { day: "2026-12-11", dimension: "device", value: "MOBILE", clicks: 1, impressions: 6, position: 2 },
  ]);
}

describe("search reads", () => {
  it("buckets the totals and weights position by impressions", async () => {
    const { points, totals } = await rolledBack(async (tx) => {
      await setUp(tx);
      return getAdminSearchSeries("7", NOW, tx);
    });
    expect(totals).toMatchObject({ clicks: 4, impressions: 40, ctr: 0.1, position: 5, days: 2 });
    expect(points).toHaveLength(7);
    expect(points.at(-1)).toEqual({ day: "2026-12-14", clicks: null, impressions: null, ctr: null, position: null });
  });

  it("starts all time at the first stored day", async () => {
    const { points } = await rolledBack(async (tx) => {
      await setUp(tx);
      return getAdminSearchSeries("all", NOW, tx);
    });
    expect(points.find(({ day }) => day === "2026-10-01")?.clicks).toBe(100);
  });

  it("sorts queries by each column, a smaller position first", async () => {
    const result = await rolledBack(async (tx) => {
      await setUp(tx);
      const by = async (sort: "clicks" | "impressions" | "ctr" | "position", descending: boolean) =>
        (await getAdminSearchQueries("30", NOW, tx, { sort, descending })).map(({ query }) => query);
      return {
        clicks: await by("clicks", true),
        impressions: await by("impressions", true),
        ctr: await by("ctr", true),
        position: await by("position", false),
        first: (await getAdminSearchQueries("30", NOW, tx))[0],
      };
    });
    expect(result.clicks).toEqual(["made-up a", "made-up b"]);
    expect(result.impressions).toEqual(["made-up b", "made-up a"]);
    expect(result.ctr).toEqual(["made-up a", "made-up b"]);
    expect(result.position).toEqual(["made-up b", "made-up a"]);
    expect(result.first).toEqual({ query: "made-up a", clicks: 2, impressions: 8, ctr: 0.25, position: 6 });
  });

  it("totals the dimensions and leaves an unknown page without a puzzle", async () => {
    const result = await rolledBack(async (tx) => {
      await setUp(tx);
      return {
        dimensions: await getAdminSearchDimensions("30", NOW, tx),
        pages: await getAdminSearchPages("30", NOW, tx),
      };
    });
    expect(result.dimensions.device).toEqual([{ dimension: "device", value: "MOBILE", clicks: 2, impressions: 10 }]);
    expect(result.dimensions.country).toEqual([]);
    expect(result.pages).toEqual([expect.objectContaining({ path: "/gears", typeKey: null, slug: null })]);
  });

  it("reads the latest sitemap status and groups index coverage", async () => {
    const result = await rolledBack(async (tx) => {
      await setUp(tx);
      await tx.insert(searchSitemapDays).values(
        ["2026-12-13", "2026-12-14"].map((day) => ({ day, isPending: false, errors: 0, warnings: 0 })),
      );
      await tx.insert(searchSitemapContents).values({ day: "2026-12-14", type: "web", submitted: 3 });
      const checkedAt = new Date("2026-12-14T08:00:00Z");
      await tx.insert(searchIndexPages).values([
        { path: "/a", verdict: "PASS", coverageState: "Indexed", checkedAt },
        { path: "/b", verdict: "NEUTRAL", coverageState: "Discovered", checkedAt },
        { path: "/c" },
      ]);
      return { sitemap: await getAdminSitemapStatus(undefined, undefined, tx), coverage: await getAdminIndexCoverage(undefined, undefined, tx) };
    });
    expect(result.sitemap).toMatchObject({ day: "2026-12-14", contents: [{ type: "web", submitted: 3 }] });
    expect(result.coverage).toMatchObject({ total: 3, checked: 2, indexed: 1 });
    expect(result.coverage.groups.map(({ coverageState, paths }) => [coverageState, paths])).toEqual([
      ["Indexed", ["/a"]],
      ["Discovered", ["/b"]],
    ]);
  });
});
