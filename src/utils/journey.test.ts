import { describe, expect, it } from "vitest";
import {
  JOURNEY_HOST_MAX_LENGTH,
  JOURNEY_MAX_STEPS,
  JOURNEY_PATH_MAX_LENGTH,
} from "@/config/analytics";
import {
  EMPTY_JOURNEY,
  isRecordablePath,
  journeyRows,
  referrerHostOf,
  takeBatch,
  visitPage,
  visitSource,
} from "./journey";

const MIN = 60_000;

describe("visitPage and takeBatch", () => {
  it("makes the first page the entry and the next three steps, and sends them as one batch", () => {
    let state = visitPage(EMPTY_JOURNEY, "/", 1000, "example.org");
    state = visitPage(state, "/puzzles", 2000);
    state = visitPage(state, "/puzzles/gears", 3000);
    state = visitPage(state, "/puzzles/gears/one", 4000);
    const { batch, state: after } = takeBatch(state);
    expect(batch?.entry).toEqual({ path: "/", at: 1000, referrerHost: "example.org" });
    expect(batch?.steps.map((step) => step.path)).toEqual(["/puzzles", "/puzzles/gears", "/puzzles/gears/one"]);
    expect(takeBatch(after).batch).toBeNull();
  });

  it("counts the same path in a row once, so a reload is not a step", () => {
    const first = visitPage(EMPTY_JOURNEY, "/about", 0);
    const again = visitPage(takeBatch(first).state, "/about", MIN);
    expect(takeBatch(again).batch).toBeNull();
  });

  it("starts a new visit, with a new entry, after 30 minutes", () => {
    const state = visitPage(visitPage(EMPTY_JOURNEY, "/", 0), "/about", 31 * MIN);
    expect(state.entry?.path).toBe("/about");
    expect(state.steps).toEqual([]);
  });

  it("keeps at most the step limit", () => {
    let state = visitPage(EMPTY_JOURNEY, "/", 0);
    for (let i = 1; i < 60; i++) state = visitPage(state, i % 2 ? "/about" : "/play", i);
    expect(state.steps).toHaveLength(JOURNEY_MAX_STEPS);
  });
});

describe("isRecordablePath", () => {
  it("accepts listed routes and rejects everything that can carry a token or is private", () => {
    for (const path of ["/", "/puzzles", "/puzzles/gears", "/puzzles/gears/one", "/play/word-games"]) {
      expect(isRecordablePath(path), path).toBe(true);
    }
    for (const path of [
      "/admin",
      "/admin/journeys",
      "/api/events",
      "/go/print",
      "/dev/gears",
      "/sign-in",
      "/reset-password",
      "/settings",
      "/unsubscribe",
      "/snowed-in/confirm",
      "/puzzles/gears/one?x=1",
      "/puzzles/gears/one#top",
      "/puzzles/gears/one/extra",
      "/about/",
      "",
      `/puzzles/gears/${"a".repeat(JOURNEY_PATH_MAX_LENGTH)}`,
    ]) {
      expect(isRecordablePath(path), path).toBe(false);
    }
  });
});

describe("journeyRows", () => {
  const now = Date.UTC(2026, 11, 18, 12);
  it("keeps allowed paths in time order and drops excluded paths and times outside the last hour", () => {
    const rows = journeyRows(
      {
        entry: { path: "/", at: now - 5 * MIN, referrerHost: "example.org" },
        steps: [
          { path: "/admin", at: now - 4 * MIN },
          { path: "/about", at: now - 3 * MIN },
          { path: "/puzzles", at: now - 61 * MIN },
          { path: "/play", at: now + 5 * MIN },
        ],
      },
      now,
    );
    expect(rows.map((row) => [row.kindKey, row.path, row.referrerHost])).toEqual([
      ["entry", "/", "example.org"],
      ["page_step", "/about", null],
    ]);
  });
});

describe("visitSource and referrerHostOf", () => {
  it("prefers a tag, groups search engines, and calls no referrer direct", () => {
    expect(visitSource("print", "www.google.com")).toBe("print");
    expect(visitSource(null, "www.google.co.uk")).toBe("search");
    expect(visitSource(null, "duckduckgo.com")).toBe("search");
    expect(visitSource(null, "news.example.org")).toBe("news.example.org");
    expect(visitSource(null, null)).toBe("direct");
  });

  it("keeps the hostname only and ignores the site itself", () => {
    expect(referrerHostOf("https://Example.org/a/b?q=secret#x", "ludwigpuzzles.com")).toBe("example.org");
    expect(referrerHostOf("https://ludwigpuzzles.com/about", "ludwigpuzzles.com")).toBeUndefined();
    expect(referrerHostOf("not a url", "ludwigpuzzles.com")).toBeUndefined();
  });

  it("drops a host too long to store, so the visit's batch still parses", () => {
    const host = `${"x".repeat(JOURNEY_HOST_MAX_LENGTH)}.example.org`;
    expect(referrerHostOf(`https://${host}/`, "ludwigpuzzles.com")).toBeUndefined();
  });
});
