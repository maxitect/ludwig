import { describe, expect, it } from "vitest";
import { parseUnicodeRange, rangeCovers } from "./unicode-range";

const LATIN =
  "U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+304, U+308, U+329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const LATIN_EXT = "U+100-2BA, U+2BD-2C5, U+2C7-2CC, U+2CE-2D7, U+2DD-2FF, U+1E00-1E9F, U+20A0-20AB";

describe("parseUnicodeRange", () => {
  it.each([
    ["U+0-FF", [[0x0, 0xff]]],
    ["U+0000-00FF", [[0x0, 0xff]]],
    ["u+0000-00ff", [[0x0, 0xff]]],
    ["U+131", [[0x131, 0x131]]],
    ["U+4??", [[0x400, 0x4ff]]],
    ["U+0-FF, U+131, U+152-153", [[0x0, 0xff], [0x131, 0x131], [0x152, 0x153]]],
    ["", []],
  ])("parses %j", (value, spans) => {
    expect(parseUnicodeRange(value)).toEqual(spans);
  });
});

describe("rangeCovers", () => {
  it("matches basic latin text whichever way the browser writes the latin range", () => {
    expect(rangeCovers("U+0-FF", "Sarah, Tom")).toBe(true);
    expect(rangeCovers("U+0000-00FF", "Sarah, Tom")).toBe(true);
    expect(rangeCovers(LATIN, "Sarah, Tom")).toBe(true);
  });

  it("matches a multi-range face by any of its ranges", () => {
    expect(rangeCovers(LATIN, "Histo…")).toBe(true);
    expect(rangeCovers(LATIN_EXT, "Łódź")).toBe(true);
  });

  it("matches the latin face on typographic marks a preview draws", () => {
    for (const mark of ["×", "–", "’", "…"]) expect(rangeCovers(LATIN, mark)).toBe(true);
    expect(rangeCovers(LATIN, "♔")).toBe(false);
  });

  it("skips a face that draws none of the text", () => {
    expect(rangeCovers(LATIN_EXT, "Sarah, Tom")).toBe(false);
    expect(rangeCovers("U+301, U+400-45F, U+490-491", "3.7.6")).toBe(false);
  });

  it("treats a face without a range as drawing everything", () => {
    expect(rangeCovers("", "anything")).toBe(true);
  });
});
