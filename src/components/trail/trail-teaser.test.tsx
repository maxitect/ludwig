import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { firstClueLine, TrailTeaser } from "./trail-teaser";

describe("TrailTeaser", () => {
  it("opens the first clue on 20 December for the tentative air date", () => {
    expect(renderToStaticMarkup(<TrailTeaser />)).toContain(
      "The first clue opens on 20 December.",
    );
  });

  it("reads 25 December when the air date moves to 31 December", () => {
    const html = renderToStaticMarkup(<TrailTeaser airDate="2026-12-31" />);
    expect(html).toContain("The first clue opens on 25 December.");
    expect(html).not.toContain("19 December");
    expect(firstClueLine("2026-12-31")).toBe(
      "The first clue opens on 25 December.",
    );
  });

  it("never prints the air date", () => {
    expect(renderToStaticMarkup(<TrailTeaser />)).not.toContain("26 December");
  });
});
