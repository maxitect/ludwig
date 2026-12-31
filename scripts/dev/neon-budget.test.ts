import { describe, expect, it } from "vitest";
import { causeOf, projection, rank } from "./neon-budget";

const january = { allowance: 100, start: new Date("2027-01-01T00:00:00Z"), end: new Date("2027-02-01T00:00:00Z") };

describe("projection", () => {
  it("dates the day the allowance runs out at the rate so far", () => {
    const { perDay, runsOut } = projection({ ...january, used: 50, now: new Date("2027-01-11T00:00:00Z") });
    expect(perDay).toBe(5);
    expect(runsOut?.toISOString()).toBe("2027-01-21T00:00:00.000Z");
  });

  it("gives no date when the period ends first", () => {
    expect(projection({ ...january, used: 26, now: new Date("2027-01-11T00:00:00Z") }).runsOut).toBeNull();
  });
});

const minutes = (n: number) => n * 60_000;

describe("rank", () => {
  it("counts for a cause only the awake time no other holds", () => {
    const touches = new Map([
      ["pages", [0, minutes(30)]],
      ["writes", [minutes(2)]],
    ]);
    const { total, causes } = rank(touches, [[0, minutes(60)]]);
    expect(total).toBe(minutes(12));
    expect(causes.map(({ cause, alone }) => [cause, alone])).toEqual([
      ["pages", minutes(7)],
      ["writes", minutes(2)],
    ]);
  });
});

describe("causeOf", () => {
  const request = { requestPath: "/puzzles/sudoku/back-page", requestMethod: "GET", responseStatusCode: 200, source: "serverless", cache: "HIT" };

  it("needs no query for a held page or a static file", () => {
    expect(causeOf(request)).toBeNull();
    expect(causeOf({ ...request, cache: "STALE", source: "static" })).toBeNull();
  });

  it("names a refresh, a first render and an analytics write", () => {
    expect(causeOf({ ...request, cache: "STALE" })).toBe("cached pages refreshing");
    expect(causeOf({ ...request, cache: "MISS" })).toBe("first render of a page not held");
    expect(causeOf({ ...request, requestPath: "/api/events", requestMethod: "POST" })).toBe("analytics and consent writes");
  });
});
