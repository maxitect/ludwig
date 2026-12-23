import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { content } from "../../../../content/detective-scene/cambridge-night";
import { regionsOverlap } from "../../_shared/regions";
import { scenes } from "./index";

const { Card, cardMarks } = scenes["cambridge-night"];
const markup = renderToStaticMarkup(createElement(Card));

/** How far a red mark stays from a hidden title, in scene units: more than any notice is tall. */
const CLEAR = 100;

/** Where each title hides, as `x y width height`: a change to the art must not move one. */
const REGIONS = {
  "Ludwig": "4 400 52 72",
  "Father Brown": "94 233 62 66",
  "Grantchester": "234 648 110 30",
  "Unforgotten": "18 288 72 64",
  "Endeavour": "16 229 76 56",
  "Silent Witness": "520 366 54 80",
  "Waking the Dead": "474 710 194 42",
  "Midsomer Murders": "518 306 194 46",
  "Happy Valley": "220 276 80 66",
  "Taggart": "292 526 52 76",
  "Vera": "722 554 108 50",
  "Prime Suspect": "492 530 60 62",
  "Cracker": "203 504 46 62",
  "A Touch of Frost": "968 412 74 50",
  "Sherlock": "402 198 62 96",
  "Line of Duty": "856 516 62 68",
  "Broadchurch": "428 130 72 36",
  "Columbo": "880 432 56 44",
  "Kojak": "724 332 102 34",
  "Poirot": "736 424 70 44",
  "Cagney and Lacey": "965 246 82 72",
  "Softly, Softly": "96 302 58 50",
  "Jonathan Creek": "734 294 84 30",
  "Foyle's War": "361 390 48 76",
  "Murder, She Wrote": "416 386 42 62",
  "Law and Order": "736 216 78 68",
  "Heartbeat": "656 366 58 80",
  "Scott and Bailey": "1024 656 124 36",
  "Lewis": "950 326 110 30",
  "Shetland": "970 184 58 60",
  "Juliet Bravo": "1092 262 86 58",
  "The Bill": "430 490 46 62",
  "The Professionals": "1078 200 112 46",
  "The Sweeney": "14 556 94 38",
  "Dixon of Dock Green": "1070 330 126 36",
  "Bergerac": "352 566 68 40",
  "Bodyguard": "656 456 58 36",
  "Luther": "1076 502 116 36",
  "Wire in the Blood": "463 392 40 70",
  "Dalziel and Pascoe": "846 210 84 82",
  "Miss Marple": "116 470 64 72",
  "Death in Paradise": "720 32 240 40",
  "Inspector Morse": "100 716 76 30",
  "Whitechapel": "386 630 170 30",
  "Z-Cars": "870 702 84 46",
  "The Wire": "992 548 58 58",
};

describe("Cambridge Night's card", () => {
  it("draws no lettering", () => {
    expect(markup).not.toMatch(/<text|<tspan|<title|<image/);
  });

  it("keeps every red mark well clear of every hidden title", () => {
    expect(cardMarks.length).toBeGreaterThan(0);
    const near = cardMarks.flatMap((mark) => {
      const around = { x: mark.x - CLEAR, y: mark.y - CLEAR, width: mark.width + 2 * CLEAR, height: mark.height + 2 * CLEAR };
      return content.items.filter((item) => regionsOverlap(around, item)).map(({ title }) => title);
    });
    expect(near).toEqual([]);
  });

  it("draws red only inside its declared marks", () => {
    const red = [...markup.matchAll(/<(\w+)([^>]*ludwig-red[^>]*)>/g)].map(([, tag, attributes]) => {
      expect(tag).toBe("circle");
      const at = (name: string) => Number(new RegExp(` ${name}="([\\d.]+)"`).exec(attributes)?.[1]);
      return { x: at("cx") - at("r"), y: at("cy") - at("r"), width: 2 * at("r"), height: 2 * at("r") };
    });
    expect(red).toHaveLength(cardMarks.length);
    red.forEach((rect, i) => {
      const mark = cardMarks[i];
      expect(rect.x).toBeGreaterThanOrEqual(mark.x);
      expect(rect.y).toBeGreaterThanOrEqual(mark.y);
      expect(rect.x + rect.width).toBeLessThanOrEqual(mark.x + mark.width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(mark.y + mark.height);
    });
  });
});

it("hides every title where it always has", () => {
  const regions = content.items.map(({ title, x, y, width, height }) => [title, `${x} ${y} ${width} ${height}`]);
  expect(Object.fromEntries(regions)).toEqual(REGIONS);
});
