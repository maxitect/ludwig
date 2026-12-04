import { describe, expect, it } from "vitest";
import {
  AIR_DATE,
  currentAirDate,
  formatDay,
  isCardWindowOver,
  isTeaserVisible,
  isTrailStep,
  LEAD_INS,
  stepPublishedAt,
  stepReleaseDate,
  SUSPECTS,
  TEASER_DATE,
} from "./trail";

describe("stepReleaseDate", () => {
  it("opens steps 1 to 7 on 20 to 26 December 2026", () => {
    expect(AIR_DATE).toBe("2026-12-26");
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => stepReleaseDate(n))).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
  });

  it("follows another air date across a month end", () => {
    expect(stepReleaseDate(1, "2026-12-31")).toBe("2026-12-25");
    expect(stepReleaseDate(1, "2027-01-03")).toBe("2026-12-28");
  });

  it("formats a day without the year", () => {
    expect(formatDay("2026-12-20")).toBe("20 December");
  });
});

describe("isTeaserVisible", () => {
  const justBefore = new Date("2026-12-11T23:59:59Z");
  const onTheDay = new Date("2026-12-12T00:00:00Z");

  it("hides the teaser on production before the teaser date", () => {
    expect(TEASER_DATE).toBe("2026-12-12");
    expect(isTeaserVisible("production", justBefore)).toBe(false);
  });

  it("shows it on production from the teaser date", () => {
    expect(isTeaserVisible("production", onTheDay)).toBe(true);
  });

  it("always shows it outside production", () => {
    expect(isTeaserVisible("preview", justBefore)).toBe(true);
    expect(isTeaserVisible("development", justBefore)).toBe(true);
    expect(isTeaserVisible(undefined, justBefore)).toBe(true);
  });

  it("follows a moved teaser date", () => {
    expect(isTeaserVisible("production", onTheDay, "2026-12-15")).toBe(false);
  });
});

describe("SUSPECTS", () => {
  it("is alphabetical by surname", () => {
    const surnames = SUSPECTS.map(({ name }) => name.split(" ").at(-1) ?? "");
    expect(surnames).toEqual(surnames.toSorted());
  });

  it("gives Thorne's ledger line no verdict", () => {
    expect(SUSPECTS.find(({ name }) => name === "Jasper Thorne")?.ledger).toBe(
      "Cut out of his father's firm. They quarrelled at dinner",
    );
  });
});

describe("the air-date override", () => {
  it("falls back to AIR_DATE with no override or an empty one", () => {
    expect(currentAirDate({})).toBe(AIR_DATE);
    expect(currentAirDate({ TRAIL_AIR_DATE: "" })).toBe(AIR_DATE);
  });

  it("moves all seven steps to 25 to 31 December for 2026-12-31", () => {
    const airDate = currentAirDate({ TRAIL_AIR_DATE: "2026-12-31" });
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => stepReleaseDate(n, airDate))).toEqual([
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
    ]);
  });

  it("rejects a malformed or impossible date", () => {
    expect(() => currentAirDate({ TRAIL_AIR_DATE: "31/12/2026" })).toThrow();
    expect(() => currentAirDate({ TRAIL_AIR_DATE: "2026-02-30" })).toThrow();
  });

  it("publishes a step at London midnight of its day", () => {
    expect(stepPublishedAt(1, "2026-12-26").toISOString()).toBe("2026-12-20T00:00:00.000Z");
    expect(stepPublishedAt(1, "2026-06-25").toISOString()).toBe("2026-06-18T23:00:00.000Z");
  });
});

describe("isCardWindowOver", () => {
  it("keeps the cards for 14 days after the air date, then ends", () => {
    expect(isCardWindowOver("2026-12-10", "2026-12-26")).toBe(false);
    expect(isCardWindowOver("2027-01-09", "2026-12-26")).toBe(false);
    expect(isCardWindowOver("2027-01-10", "2026-12-26")).toBe(true);
  });
});

describe("the trail steps", () => {
  it("gives each of the six clue steps a lead-in and no other puzzle", () => {
    expect(Object.keys(LEAD_INS)).toHaveLength(6);
    expect(isTrailStep("the-night-rota")).toBe(true);
    expect(isTrailStep("the-building-site")).toBe(false);
    expect(isTrailStep("constructor")).toBe(false);
  });
});
