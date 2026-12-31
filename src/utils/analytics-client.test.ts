import { afterEach, describe, expect, it, vi } from "vitest";
import { countedPageView, landingFromSearch } from "./analytics-client";

describe("countedPageView", () => {
  afterEach(() => vi.unstubAllGlobals());
  const view = (path: string) => ({ type: "pageview", url: `https://example.org${path}` });
  const stored = (since: string | null) => vi.stubGlobal("localStorage", { getItem: () => since });

  it("drops every /admin page and keeps the rest", () => {
    stored(null);
    expect(countedPageView(view("/admin"))).toBeNull();
    expect(countedPageView(view("/admin/traffic?without=XA"))).toBeNull();
    expect(countedPageView(view("/about"))).toEqual(view("/about"));
    expect(countedPageView(view("/administrator"))).toEqual(view("/administrator"));
  });

  it("drops everything from a browser switched off", () => {
    stored("2026-03-09T10:00:00.000Z");
    expect(countedPageView(view("/about"))).toBeNull();
  });
});

describe("landingFromSearch", () => {
  it("reads the source, medium and campaign", () => {
    expect(
      landingFromSearch("?utm_source=T255&utm_medium=post&utm_campaign=test"),
    ).toEqual({
      kind: "landing",
      utmSource: "t255",
      utmMedium: "post",
      utmCampaign: "test",
    });
  });

  it("is null without a usable source", () => {
    expect(landingFromSearch("")).toBeNull();
    expect(landingFromSearch("?utm_medium=post")).toBeNull();
    expect(landingFromSearch("?utm_source=<script>")).toBeNull();
    expect(landingFromSearch(`?utm_source=${"a".repeat(65)}`)).toBeNull();
  });

  it("drops an unusable medium or campaign but keeps the landing", () => {
    expect(landingFromSearch("?utm_source=a&utm_medium=%20&utm_campaign=x y")).toEqual({
      kind: "landing",
      utmSource: "a",
      utmMedium: undefined,
      utmCampaign: undefined,
    });
  });
});
