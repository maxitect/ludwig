import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWebAnalytics } from "./vercel-analytics";

afterEach(() => vi.restoreAllMocks());

describe("fetchWebAnalytics", () => {
  it("asks the aggregate endpoint for one production day, with the token as bearer", async () => {
    const network = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ data: [{ visitors: 1, pageviews: 2, requestPath: "/" }] }));
    const rows = await fetchWebAnalytics("secret-token", "2026-12-10", "requestPath");
    expect(rows).toEqual([{ visitors: 1, pageviews: 2, requestPath: "/" }]);
    const [url, init] = network.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.origin + parsed.pathname).toBe(
      "https://api.vercel.com/v1/query/web-analytics/visits/aggregate",
    );
    expect(Object.fromEntries(parsed.searchParams)).toMatchObject({
      by: "requestPath",
      since: "2026-12-10T00:00:00Z",
      until: "2026-12-10T23:00:00Z",
      limit: "100",
      environment: "production",
    });
    expect(init?.headers).toEqual({ Authorization: "Bearer secret-token" });
  });

  it("asks for a day's total without a limit and names a failure without the token", async () => {
    const network = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("no", { status: 402 }));
    await expect(fetchWebAnalytics("secret-token", "2026-12-10", "day")).rejects.toThrow(
      "Vercel Web Analytics answered 402 for day",
    );
    const params = new URL(String(network.mock.calls[0][0])).searchParams;
    expect(params.get("until")).toBe("2026-12-10T00:00:00Z");
    expect(params.has("limit")).toBe(false);
    await expect(fetchWebAnalytics("secret-token", "2026-12-10", "day")).rejects.not.toThrow(
      /secret-token/,
    );
  });
});
