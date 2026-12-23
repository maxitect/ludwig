import { describe, expect, it } from "vitest";
import { localStreak } from "./local-streak";

const at = (instant: string) => ({ completedAt: new Date(instant).getTime() });

describe("localStreak", () => {
  const now = new Date("2026-11-10T12:00:00Z");

  it("counts the London days in a row up to today, once each", () => {
    expect(
      localStreak(
        [at("2026-11-08T09:00:00Z"), at("2026-11-09T09:00:00Z"), at("2026-11-10T08:00:00Z"), at("2026-11-10T09:00:00Z")],
        now,
      ),
    ).toBe(3);
  });

  it("stops at a gap, and is nothing without a solve today", () => {
    expect(localStreak([at("2026-11-07T09:00:00Z"), at("2026-11-10T09:00:00Z")], now)).toBe(1);
    expect(localStreak([at("2026-11-09T09:00:00Z")], now)).toBe(0);
    expect(localStreak([{ completedAt: undefined }], now)).toBe(0);
  });

  it("takes the day from London, not UTC", () => {
    const summer = new Date("2026-06-10T12:00:00Z");
    expect(localStreak([at("2026-06-08T23:30:00Z"), at("2026-06-10T09:00:00Z")], summer)).toBe(2);
  });
});
