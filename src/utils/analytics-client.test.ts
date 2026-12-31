import { afterEach, describe, expect, it, vi } from "vitest";
import { countedPageView, landingFromSearch } from "./analytics-client";

describe("countedPageView", () => {
  afterEach(() => vi.unstubAllGlobals());
  const view = (path: string) => ({ type: "pageview", url: `https://example.org${path}` });
  const stored = (since: string | null) => vi.stubGlobal("localStorage", { getItem: () => since });

  it.each([
    "/admin",
    "/admin/",
    "/admin?range=7",
    "/admin#top",
    "/admin/traffic",
    "/admin/traffic?without=XA",
    "/admin/puzzles/anagram/one",
  ])("drops %s", (path) => {
    stored(null);
    expect(countedPageView(view(path))).toBeNull();
  });

  it.each(["/", "/about", "/administrator", "/admin-notes", "/play/admin", "/about?from=/admin", "/about#/admin/"])(
    "keeps %s as it is",
    (path) => {
      stored(null);
      expect(countedPageView(view(path))).toEqual(view(path));
    },
  );

  it("keeps the view when the browser refuses storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
    });
    expect(countedPageView(view("/about"))).toEqual(view("/about"));
    expect(countedPageView(view("/admin"))).toBeNull();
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
