import { describe, expect, it } from "vitest";
import { landingFromSearch } from "./analytics-client";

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
