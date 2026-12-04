import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESK_SHAPE } from "./desk-shape";

const css = readFileSync("src/app/globals.css", "utf8");
const mediaOf = (variant: string) => new RegExp(`@custom-variant ${variant} \\{\\s*@media ([^{]+)\\{`).exec(css)?.[1] ?? "";

describe("the Desk's shape query", () => {
  it("is the same text in the CSS variants as in the scene's chunk choice", () => {
    expect(mediaOf("board")).toContain(DESK_SHAPE.portrait);
    expect(mediaOf("scene")).toContain(DESK_SHAPE.landscape);
  });

  it("is the only size condition on either hero", () => {
    for (const variant of ["board", "scene"]) expect(mediaOf(variant)).not.toMatch(/width|height/);
  });
});
