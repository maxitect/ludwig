import { describe, expect, it } from "vitest";
import { bucketStart, bucketStarts } from "./admin-buckets";

describe("bucketStart", () => {
  it("keeps a day, moves to the Monday of its week and to the first of its month", () => {
    expect(bucketStart("2026-03-10", "day")).toBe("2026-03-10");
    expect(bucketStart("2026-03-10", "week")).toBe("2026-03-09");
    expect(bucketStart("2026-03-08", "week")).toBe("2026-03-02");
    expect(bucketStart("2026-03-10", "month")).toBe("2026-03-01");
  });
});

describe("bucketStarts", () => {
  it("lists each week and month once, across a year end", () => {
    expect(bucketStarts("2026-12-29", "2027-01-12", "week")).toEqual([
      "2026-12-28",
      "2027-01-04",
      "2027-01-11",
    ]);
    expect(bucketStarts("2026-11-15", "2027-02-02", "month")).toEqual([
      "2026-11-01",
      "2026-12-01",
      "2027-01-01",
      "2027-02-01",
    ]);
    expect(bucketStarts("2026-03-04", "2026-03-10", "day")).toHaveLength(7);
  });
});
