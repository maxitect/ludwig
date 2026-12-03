import { describe, expect, it } from "vitest";
import { deskSeason, isChristmas } from "./season";

describe("isChristmas", () => {
  it.each([
    ["2026-11-30", false],
    ["2026-12-01", true],
    ["2026-12-31", true],
    ["2027-01-01", true],
    ["2027-01-06", true],
    ["2027-01-07", false],
    ["2027-07-15", false],
  ])("%s is %s", (today, expected) => {
    expect(isChristmas(today)).toBe(expected);
  });
});

describe("deskSeason", () => {
  it("follows the date with no override", () => {
    expect(deskSeason("2026-12-03", undefined, "production")).toBe("christmas");
    expect(deskSeason("2027-01-07", undefined, "preview")).toBeNull();
  });

  it("takes DESK_SEASON outside production", () => {
    expect(deskSeason("2027-07-15", "christmas", "preview")).toBe("christmas");
    expect(deskSeason("2027-07-15", "christmas", undefined)).toBe("christmas");
    expect(deskSeason("2026-12-03", "none", "preview")).toBeNull();
    expect(deskSeason("2026-12-03", "none", "development")).toBeNull();
  });

  it("ignores DESK_SEASON on production", () => {
    expect(deskSeason("2027-07-15", "christmas", "production")).toBeNull();
    expect(deskSeason("2026-12-03", "none", "production")).toBe("christmas");
  });
});
