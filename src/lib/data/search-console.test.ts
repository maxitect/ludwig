import { generateKeyPairSync, createVerify } from "node:crypto";
import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { rolledBack, type Tx } from "@/db/integrity/harness";
import { parseEnv } from "@/env";
import {
  createSearchConsole,
  serviceAccountAssertion,
  type SearchConsole,
  type SearchQuery,
  type SearchRow,
} from "@/lib/search-console";
import {
  importSearchConsole,
  importSearchPerformance,
  importSitemapStatus,
  inspectSitemapPages,
  pacificDate,
  pagePath,
  safeError,
} from "./search-console";

vi.mock("@/lib/sentry/report", () => ({ reportJobError: vi.fn() }));
const { reportJobError } = await import("@/lib/sentry/report");

const NOW = new Date("2026-12-14T08:00:00Z");

const row = (keys: string[], clicks: number, impressions: number, position = 4.25): SearchRow => ({
  keys,
  clicks,
  impressions,
  position,
});

/** A property holding these final days. Each day's query rows add up to less than its totals. */
function property(days: string[], queries = [row(["made-up query"], 1, 3)]) {
  const calls: SearchQuery[] = [];
  const answer: Record<string, SearchRow[]> = {
    "": [{ clicks: 7, impressions: 90, position: 12.3456789 }],
    query: queries,
    page: [
      row(["https://ludwigpuzzles.com/gears"], 2, 10),
      row(["http://www.ludwigpuzzles.com/gears"], 1, 2),
    ],
    country: [row(["gbr"], 5, 50), row(["usa"], 1, 20)],
    device: [row(["MOBILE"], 4, 60)],
  };
  const api: Pick<SearchConsole, "query"> = {
    async query(request) {
      calls.push(request);
      const dimension = request.dimensions?.[0] ?? "";
      const rows =
        dimension === "date"
          ? days
              .filter((day) => day >= request.startDate && day <= request.endDate)
              .map((day) => row([day], 7, 90))
          : answer[dimension];
      return rows.slice(request.startRow, request.startRow + request.rowLimit);
    },
  };
  return { api, calls };
}

async function clear(tx: Tx) {
  await tx.execute(sql`delete from search_daily_totals`);
  await tx.execute(sql`delete from search_sitemap_days`);
  await tx.execute(sql`delete from search_index_pages`);
}

const counts = async (tx: Tx) => {
  const { rows } = await tx.execute<Record<string, number>>(sql`
    select (select count(*) from search_daily_totals)::integer as totals,
           (select count(*) from search_daily_queries)::integer as queries,
           (select count(*) from search_daily_pages)::integer as pages,
           (select count(*) from search_daily_dimension_values)::integer as dims
  `);
  return rows[0];
};

describe("search performance import", () => {
  it("stores each final day, and a second run adds nothing", async () => {
    const result = await rolledBack(async (tx) => {
      await clear(tx);
      const { api, calls } = property(["2026-12-10", "2026-12-11"]);
      const first = await importSearchPerformance(api, { now: NOW, client: tx });
      const afterFirst = await counts(tx);
      const second = await importSearchPerformance(api, { now: NOW, client: tx });
      return { first, second, afterFirst, afterSecond: await counts(tx), calls };
    });
    expect(result.first).toEqual(["2026-12-10", "2026-12-11"]);
    expect(result.second).toEqual([]);
    expect(result.afterFirst).toEqual({ totals: 2, queries: 2, pages: 4, dims: 6 });
    expect(result.afterSecond).toEqual(result.afterFirst);
    expect(result.calls.at(-1)).toMatchObject({ startDate: "2026-12-12", dimensions: ["date"] });
  });

  it("stores Google's property totals, not the sum of the query rows", async () => {
    const stored = await rolledBack(async (tx) => {
      await clear(tx);
      await importSearchPerformance(property(["2026-12-10"]).api, { now: NOW, client: tx });
      const { rows } = await tx.execute(
        sql`select clicks, impressions, position from search_daily_totals`,
      );
      return rows[0];
    });
    expect(stored).toEqual({ clicks: 7, impressions: 90, position: 12.3456789 });
  });

  it("catches up missed days", async () => {
    const days = await rolledBack(async (tx) => {
      await clear(tx);
      await importSearchPerformance(property(["2026-12-08"]).api, { now: NOW, client: tx });
      const all = ["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];
      return importSearchPerformance(property(all).api, { now: NOW, client: tx });
    });
    expect(days).toEqual(["2026-12-09", "2026-12-10", "2026-12-11"]);
  });

  it("fetches a day with more rows than one page whole", async () => {
    const queries = Array.from({ length: 25_001 }, (_, index) => row([`made-up ${index}`], 0, 1));
    const { stored, starts } = await rolledBack(async (tx) => {
      await clear(tx);
      const { api, calls } = property(["2026-12-10"], queries);
      await importSearchPerformance(api, { now: NOW, client: tx });
      return {
        stored: await counts(tx),
        starts: calls.filter((call) => call.dimensions?.[0] === "query").map((call) => call.startRow),
      };
    });
    expect(stored.queries).toBe(25_001);
    expect(starts).toEqual([0, 25_000]);
  });

  it("fetches all the API holds when asked for everything, and changes nothing", async () => {
    const result = await rolledBack(async (tx) => {
      await clear(tx);
      const { api } = property(["2026-12-09", "2026-12-10"]);
      await importSearchPerformance(property(["2026-12-10"]).api, { now: NOW, client: tx });
      const first = await importSearchPerformance(api, { now: NOW, client: tx, everything: true });
      const afterFirst = await counts(tx);
      await importSearchPerformance(api, { now: NOW, client: tx, everything: true });
      return { first, afterFirst, afterSecond: await counts(tx) };
    });
    expect(result.first).toEqual(["2026-12-09", "2026-12-10"]);
    expect(result.afterSecond).toEqual(result.afterFirst);
  });

  it("keeps the canonical origin's path and another host's whole URL", () => {
    expect(pagePath("https://ludwigpuzzles.com/")).toBe("/");
    expect(pagePath("http://www.ludwigpuzzles.com/gears")).toBe("http://www.ludwigpuzzles.com/gears");
  });

  it("dates days in Pacific Time", () => {
    expect(pacificDate(new Date("2026-12-14T07:59:00Z"))).toBe("2026-12-13");
  });
});

describe("sitemap status", () => {
  const api = (errors: number): Pick<SearchConsole, "sitemap"> => ({
    sitemap: async () => ({
      lastSubmitted: "2026-12-11T10:00:00Z",
      lastDownloaded: undefined,
      isPending: false,
      errors,
      warnings: 0,
      contents: [{ type: "web", submitted: 3 }],
    }),
  });

  it("keeps one row per day, updated in place by a re-run", async () => {
    const rows = await rolledBack(async (tx) => {
      await clear(tx);
      await importSitemapStatus(api(0), { now: NOW, client: tx });
      await importSitemapStatus(api(2), { now: NOW, client: tx });
      const { rows } = await tx.execute(sql`
        select s.day::text, s.errors, s.last_downloaded_at as downloaded, c.type, c.submitted
          from search_sitemap_days s join search_sitemap_contents c on c.day = s.day
      `);
      return rows;
    });
    expect(rows).toEqual([
      { day: "2026-12-14", errors: 2, downloaded: null, type: "web", submitted: 3 },
    ]);
  });
});

const inspector = (seen: string[]): Pick<SearchConsole, "inspect"> => ({
  inspect: async (url) => {
    seen.push(url);
    return { verdict: "PASS", coverageState: "Submitted and indexed" };
  },
});

const indexRows = async (tx: Tx) => {
  const { rows } = await tx.execute<{ path: string; checked: boolean }>(
    sql`select path, checked_at is not null as checked from search_index_pages order by path`,
  );
  return rows;
};

describe("index coverage", () => {
  it("inspects at most the batch, oldest-checked first, and updates rows in place", async () => {
    const result = await rolledBack(async (tx) => {
      await clear(tx);
      const seen: string[] = [];
      const paths = ["/a", "/b", "/c"];
      const run = () => inspectSitemapPages(inspector(seen), paths, { client: tx, batch: 2 });
      const first = await run();
      await tx.execute(
        sql`update search_index_pages set checked_at = now() - interval '1 day' where path = '/b'`,
      );
      await run();
      return { first, seen, rows: await indexRows(tx) };
    });
    expect(result.first).toMatchObject({ inspected: 2, failed: 0 });
    expect(result.seen.map((url) => url.replace("https://ludwigpuzzles.com", ""))).toEqual([
      "/a",
      "/b",
      "/c",
      "/b",
    ]);
    expect(result.rows).toEqual([
      { path: "/a", checked: true },
      { path: "/b", checked: true },
      { path: "/c", checked: true },
    ]);
  });

  it("removes a path that leaves the sitemap, and refuses an empty sitemap", async () => {
    const rows = await rolledBack(async (tx) => {
      await clear(tx);
      await inspectSitemapPages(inspector([]), ["/a", "/b"], { client: tx });
      await inspectSitemapPages(inspector([]), ["/b"], { client: tx });
      await expect(inspectSitemapPages(inspector([]), [], { client: tx })).rejects.toThrow("no pages");
      return indexRows(tx);
    });
    expect(rows).toEqual([{ path: "/b", checked: true }]);
  });

  it("stops after a run of failures, and past its deadline", async () => {
    const result = await rolledBack(async (tx) => {
      await clear(tx);
      const inspect = vi.fn().mockRejectedValue(new Error("quota"));
      const paths = Array.from({ length: 40 }, (_, index) => `/${index}`);
      const failing = await inspectSitemapPages({ inspect }, paths, { client: tx });
      const late = await inspectSitemapPages(inspector([]), paths, { client: tx, deadline: 0 });
      return { failing, late, calls: inspect.mock.calls.length };
    });
    expect(result.failing).toMatchObject({ inspected: 0, failed: 10 });
    expect(result.calls).toBe(10);
    expect(result.late).toMatchObject({ inspected: 0, failed: 0 });
  });
});

describe("importSearchConsole", () => {
  it("logs and skips without a key, with no request", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const network = vi.spyOn(globalThis, "fetch");
    const sitemapPaths = vi.fn();
    expect(await importSearchConsole({ sitemapPaths })).toEqual({ skipped: "no key" });
    expect(network).not.toHaveBeenCalled();
    expect(sitemapPaths).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("GOOGLE_SEARCH_CONSOLE_KEY is not set"));
    network.mockRestore();
    log.mockRestore();
  });

  it("runs the other parts when one fails, and reports no statement parameters", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await rolledBack(async (tx) => {
      await clear(tx);
      const { api } = property(["2026-12-10"], [row(["secret query"], -1, 1)]);
      const summary = await importSearchConsole({
        api: {
          ...api,
          ...inspector([]),
          sitemap: async () => {
            throw new Error("secret detail");
          },
        },
        sitemapPaths: async () => ["/a"],
        now: NOW,
        client: tx,
      });
      return { summary, rows: await indexRows(tx) };
    });
    expect(result.summary).toEqual({ imported: 0, inspected: 1, failed: 0 });
    expect(result.rows).toEqual([{ path: "/a", checked: true }]);
    const reported = vi.mocked(reportJobError).mock.calls.map(([, reason]) => String(reason));
    expect(reported).toEqual([
      "Error: search console performance import failed: DrizzleQueryError 23514",
      "Error: search console sitemap status failed: Error",
    ]);
    expect(JSON.stringify(error.mock.calls)).not.toContain("secret");
    error.mockRestore();
  });

  it("reduces an unknown error to its class", () => {
    expect(safeError("x", new TypeError("secret")).message).toBe("search console x failed: TypeError");
  });
});

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const KEY = { client_email: "robot@made-up.iam.gserviceaccount.com", private_key: privateKey };

describe("Search Console API", () => {
  it("signs a read-only assertion for the token endpoint", () => {
    const [header, claims, signature] = serviceAccountAssertion(KEY, NOW).split(".");
    const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString()) as object;
    expect(decode(header)).toEqual({ alg: "RS256", typ: "JWT" });
    expect(decode(claims)).toEqual({
      iss: KEY.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_797_235_200,
      exp: 1_797_238_800,
    });
    expect(
      createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, signature, "base64url"),
    ).toBe(true);
  });

  it("asks for final web data with one token, and an error carries no response body", async () => {
    const network = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).endsWith("/token")) return Response.json({ access_token: "made-up" });
      if (String(url).endsWith("/query")) return Response.json({});
      return new Response("secret body", { status: 403 });
    });
    const api = createSearchConsole(KEY);
    const request = { startDate: "2026-12-01", endDate: "2026-12-02", rowLimit: 10, startRow: 0 };
    expect(await api.query(request)).toEqual([]);
    await expect(api.sitemap()).rejects.toThrow("Search Console sitemaps.get failed with status 403");
    expect(network).toHaveBeenCalledTimes(3);
    const [url, init] = network.mock.calls[1];
    expect(url).toBe(
      "https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aludwigpuzzles.com/searchAnalytics/query",
    );
    expect(JSON.parse(init!.body as string)).toEqual({ ...request, type: "web", dataState: "final" });
    expect(init!.headers).toMatchObject({ authorization: "Bearer made-up" });
    network.mockRestore();
  });

  it("validates the key in env without quoting it", () => {
    const source = {
      DATABASE_URL: "x",
      DATABASE_URL_UNPOOLED: "x",
      BETTER_AUTH_SECRET: "x".repeat(32),
      BETTER_AUTH_URL: "http://localhost:3000",
    };
    expect(parseEnv(source).GOOGLE_SEARCH_CONSOLE_KEY).toBeUndefined();
    expect(parseEnv({ ...source, GOOGLE_SEARCH_CONSOLE_KEY: JSON.stringify(KEY) }).GOOGLE_SEARCH_CONSOLE_KEY).toEqual(KEY);
    for (const bad of ["MADEUPSECRET{", '{"client_email":"MADEUPSECRET"}']) {
      let message = "";
      try {
        parseEnv({ ...source, GOOGLE_SEARCH_CONSOLE_KEY: bad });
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain("GOOGLE_SEARCH_CONSOLE_KEY");
      expect(message).not.toContain("MADEUPSECRET");
    }
  });
});
