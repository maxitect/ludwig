import { describe, expect, it } from "vitest";
import { firstName } from "./first-name";

describe("firstName", () => {
  it("keeps the first word of a full name", () => {
    expect(firstName("  Ada   King Lovelace ")).toBe("Ada");
  });

  it("returns a one-word name unchanged", () => {
    expect(firstName("Ludwig")).toBe("Ludwig");
  });
});
